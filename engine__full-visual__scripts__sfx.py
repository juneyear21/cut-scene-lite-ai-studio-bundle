#!/usr/bin/env python3
"""Sound effects under the voice: reels/<slug>/sfx.json -> reels/<slug>/sfx/*.mp3 and a mixed track, then onto a video.

usage: sfx.py <slug> make                 generate the sounds sfx.json names (ElevenLabs sound effects, cached)
       sfx.py <slug> mix <video> <out>    voice + sounds at their times, -14 LUFS, onto <video>'s picture

Each sound is levelled to -20 LUFS when made; a cue's db is how far under the voice it sits.
sfx.json: {"sounds": {"name": {"prompt": "...", "seconds": 1.5}}, "cues": [{"at": 9.3, "sound": "name", "db": -14}]}
A sound is made once and kept; delete its mp3 to make it again. The voice always stays on top.

Generated air sounds nearly always carry a mains hum, whatever the prompt says, so the mix cleans every bed (a sound of
BED seconds or more) and holds it at BED_DB or lower, softens every sound's edges and uses one steady gain. The files in sfx/ are never changed by it.
"""
import json, re, subprocess, sys, tempfile, urllib.request, urllib.error
from pathlib import Path
import numpy as np
from voice import API, ROOT, api_key


def make(reel, spec):
    (reel / "sfx").mkdir(exist_ok=True)
    for name, s in spec["sounds"].items():
        out = reel / "sfx" / f"{name}.mp3"
        if out.exists():
            continue
        body = {"text": s["prompt"], "duration_seconds": s["seconds"], "prompt_influence": 0.6}
        req = urllib.request.Request(f"{API}/sound-generation", data=json.dumps(body).encode(),
                                     headers={"xi-api-key": api_key(), "Content-Type": "application/json"})
        try:
            out.write_bytes(urllib.request.urlopen(req, timeout=180).read())
        except urllib.error.HTTPError as e:
            sys.exit(f"ElevenLabs refused {name} ({e.code}): {e.read().decode()[:300]}")
        level(out)
        print("made", out.name)


def loudness(path):
    log = subprocess.run(["ffmpeg", "-i", str(path), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])


def level(mp3, target=-20.0):
    """Every sound to the same loudness (the voice is about -21 LUFS), so a cue's db means "this far under the voice"."""
    tmp = mp3.with_suffix(".tmp.mp3")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(mp3), "-af", f"volume={target - loudness(mp3):.1f}dB,alimiter=limit=0.95",
                    "-c:a", "libmp3lame", "-q:a", "2", str(tmp)], check=True)
    tmp.replace(mp3)


RATE, BED = 48000, 8  # a sound this many seconds long is the air of a place, not an effect
BED_DB = -32  # the loudest a bed may sit under the voice: above this its hiss is heard in every pause


def read(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "2", "-ar", str(RATE), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).T.astype(float)


def dehum(x):
    """Bring every multiple of 50 and 60 Hz down to the level of the air right beside it."""
    n = x.shape[1]
    spec, per = np.fft.rfft(x), n / RATE  # per = bins in one Hz
    for hz in sorted({*range(50, 20000, 50), *range(60, 20000, 60)}):
        c, near, far = round(hz * per), round(1.5 * per), round(5 * per)
        lo, hi = max(c - near, 0), c + near + 1
        for ch in spec:
            beside = np.abs(np.concatenate([ch[max(c - far, 0):lo], ch[hi:c + far]]))
            mag = np.abs(ch[lo:hi])
            ch[lo:hi] *= np.minimum(1, np.median(beside) / (mag + 1e-12))
    return np.fft.irfft(spec, n)


def clean_bed(src, out):
    """The bed without hum and rumble, back at -20 LUFS."""
    x = dehum(read(src))
    f32 = ["-f", "f32le", "-ar", str(RATE), "-ac", "2"]
    tmp = out.with_suffix(".tmp.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *f32, "-i", "-", "-af", "highpass=f=180,lowpass=f=12000", "-c:a", "pcm_f32le", str(tmp)],
                   input=x.T.astype(np.float32).tobytes(), check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(tmp), "-af", f"volume={-20 - loudness(tmp):.1f}dB",
                    "-c:a", "pcm_f32le", str(out)], check=True)


def mix(reel, spec, video, out):
    cues = spec["cues"]
    with tempfile.TemporaryDirectory() as d:
        d, files, secs = Path(d), {}, {}
        for name in {c["sound"] for c in cues}:
            files[name] = reel / "sfx" / f"{name}.mp3"
            secs[name] = read(files[name]).shape[1] / RATE
            if secs[name] >= BED:
                clean_bed(files[name], d / f"{name}.wav")
                files[name] = d / f"{name}.wav"
        args, chains = ["ffmpeg", "-y", "-v", "error", "-i", str(reel / "voice.mp3")], []
        for i, c in enumerate(cues):
            n = c["sound"]
            args += ["-i", str(files[n])]
            bed = secs[n] >= BED
            fin, fout = (2, 2) if bed else (0.004, 0.08)
            db = min(c.get("db", -8), BED_DB) if bed else c.get("db", -8)
            chains.append(f"[{i + 1}:a]aresample={RATE},aformat=channel_layouts=stereo,highpass=f=60,lowpass=f=14500,"
                          f"afade=t=in:d={fin},afade=t=out:st={max(secs[n] - fout, 0):.3f}:d={fout},"
                          f"volume={db}dB,adelay={int(c['at'] * 1000)}:all=1[s{i}]")
        sounds = "".join(f"[s{i}]" for i in range(len(cues)))
        graph = ";".join(chains + [
            f"{sounds}amix=inputs={len(cues)}:normalize=0[fx]",
            f"[0:a]aresample={RATE},aformat=channel_layouts=stereo[v]",
            "[v][fx]amix=inputs=2:normalize=0:duration=first[a]"])
        wav = d / "mix.wav"
        subprocess.run(args + ["-filter_complex", graph, "-map", "[a]", "-c:a", "pcm_f32le", str(wav)], check=True)
        # one steady gain to -14 LUFS: loudnorm turns the background up whenever the voice pauses.
        # apad, so a voice a little shorter than the picture never cuts the last frames off
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(video), "-i", str(wav), "-map", "0:v", "-map", "1:a",
                        "-af", f"volume={-14 - loudness(wav):.2f}dB,alimiter=limit=0.8:level=0:attack=2:release=60,apad",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", str(RATE), "-shortest", str(out)], check=True)
    print("mixed", out)


if __name__ == "__main__":
    reel = ROOT / "reels" / sys.argv[1]
    spec = json.loads((reel / "sfx.json").read_text())
    make(reel, spec) if sys.argv[2] == "make" else mix(reel, spec, Path(sys.argv[3]), Path(sys.argv[4]))
