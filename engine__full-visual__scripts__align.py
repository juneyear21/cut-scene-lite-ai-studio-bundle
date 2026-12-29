#!/usr/bin/env python3
"""caption.txt + the voice -> words.json. The caption is the script, never a transcription of the voice.

usage: align.py <slug>          (reads reels/<slug>/caption.txt and reels/<slug>/voice.*)

caption.txt, the one file that drives a reel:
  == signup | ground: light      a scene starts here (id = key in the reel's scene map; ground dark or light)
  It starts with your            one line = one caption block (two rendered lines at most)
  signup *form,*                 *word* = the block's key word, it is bold and yellow
  which has no / 🎂 *age* question,   an emoji right before a word sits inline before it; " / " = break the line here
                                 (no " / ": the engine balances the two lines itself)
  @bottom / @top                 the caption slot from the next block on
  # ...                          comment

Word times come from reels/<slug>/voice.alignment.json, which voice.py writes.

A reel in another language says so in reel.json ("lang": "es-MX"; absent means English, which runs exactly as it
always did). Then words are letters of any script, a lone " ?" sticks to the word before it (French), the multilingual
whisper model hears the take with the language set, and the caption is matched letter by letter, which also times
units written without spaces (Japanese, Chinese).
"""
import difflib, json, re, subprocess, sys, tempfile, unicodedata, wave
from pathlib import Path
import numpy as np
from where import english, reel_lang

ROOT = Path(__file__).resolve().parent.parent
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
is_emoji = lambda tok: not re.search(r"[A-Za-z0-9$€%]", tok)
# any other language: letters of any script. Joiners and emoji variation selectors are glue, not letters (🌧️ stays an emoji)
GLUE = {0x200C, 0x200D, 0x20E3} | set(range(0xFE00, 0xFE10))
letters = lambda s: "".join(c for c in unicodedata.normalize("NFC", s) if unicodedata.category(c)[0] in "LMN" and ord(c) not in GLUE)
fold = lambda s: letters(s).casefold()
is_emoji_any = lambda tok: not letters(tok) and any(unicodedata.category(c) == "So" for c in tok)
is_mark = lambda tok: not letters(tok) and not is_emoji_any(tok) and not re.search(r"[$€£¥₹%٪&+=]", tok)  # "?" after a French space


def parse(text, lang=None):
    en = english(lang)
    emoji_tok = is_emoji if en else is_emoji_any
    scenes, blocks, words, slot = [], [], [], "top"
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("=="):
            head = [p.strip() for p in line[2:].split("|")]
            ground = next((p.split(":")[1].strip() for p in head[1:] if p.startswith("ground")), "dark")
            scenes.append({"id": head[0], "ground": ground, "firstWord": len(words)})
            slot = "top"
            continue
        if line in ("@top", "@bottom"):
            slot = line[1:]
            continue
        if not scenes:
            sys.exit("caption.txt: the first line must open a scene, e.g. '== hook | ground: dark'")
        idx, emoji, br, lead = [], None, None, ""
        for tok in line.split():
            if tok == "/":
                br = len(words)
                continue
            if not en and tok.strip("*") in ("¿", "¡", "«", "“"):  # an opening mark alone belongs to the word after it
                lead = tok.strip("*") + ("\u202f" if tok.strip("*") == "«" else "")
                continue
            if not en and is_mark(tok.strip("*")) and idx:  # a mark alone belongs to the word before it (French " ?")
                words[-1]["w"] += "\u202f" + tok.strip("*")
                continue
            if emoji_tok(tok.strip("*")):
                emoji = tok.strip("*")
                continue
            key = tok.startswith("*") and tok.endswith("*")
            words.append({"w": lead + tok.strip("*"), "key": key, "emoji": emoji})
            idx.append(len(words) - 1)
            emoji, lead = None, ""
        blocks.append({"words": idx, "slot": slot, "scene": len(scenes) - 1, **({"br": br} if br is not None else {})})
    return scenes, blocks, words


def to_wav(src, rate):
    out = Path(tempfile.mkdtemp()) / "a.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(src), "-vn", "-ac", "1", "-ar", str(rate), str(out)], check=True)
    return out


def from_alignment(path):
    a = json.loads(path.read_text())
    a = a.get("alignment", a)
    out, cur = [], None
    for ch, s, e in zip(a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]):
        if ch.isspace():
            if cur:
                out.append(cur)
            cur = None
        elif cur is None:
            cur = [ch, s, e]
        else:
            cur[0] += ch
            cur[2] = e
    return out + ([cur] if cur else [])


def match(words, heard):
    a, b = [norm(w["w"]) for w in words], [norm(h[0]) for h in heard]
    missed = []
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == "equal":
            for i, j in zip(range(i1, i2), range(j1, j2)):
                words[i]["t"], words[i]["e"] = heard[j][1], heard[j][2]
        elif i2 > i1:  # the caption says something the recogniser wrote differently: spread over the same span
            t0 = heard[j1][1] if j1 < len(heard) and j2 > j1 else None
            t1 = heard[j2 - 1][2] if j2 > j1 else None
            missed.append((i1, i2, " ".join(h[0] for h in heard[j1:j2]), t0, t1))
    for i1, i2, said, t0, t1 in missed:
        lo = t0 if t0 is not None else (words[i1 - 1]["e"] if i1 else 0.0)
        hi = t1 if t1 is not None else next((w["t"] for w in words[i2:] if "t" in w), lo + 0.3 * (i2 - i1))
        total = sum(len(words[i]["w"]) for i in range(i1, i2)) or 1
        t = lo
        for i in range(i1, i2):
            d = (hi - lo) * len(words[i]["w"]) / total
            words[i]["t"], words[i]["e"] = round(t, 3), round(t + d, 3)
            t += d
        print(f"  ! caption \"{' '.join(words[i]['w'] for i in range(i1, i2))}\" / voice heard \"{said}\": timed from neighbours, check it")
    return len(missed)


def match_letters(words, heard):
    """Any language but English: the caption's words and the recogniser's tokens may not cut the text in the same
    places (Japanese has no spaces at all), so they are matched letter by letter, and a word takes the times of its
    first and last letter."""
    cap = [(i, c) for i, w in enumerate(words) for c in fold(w["w"])]
    got = []
    for txt, t0, t1 in heard:  # a token's time spread evenly over its letters
        ls = fold(txt)
        for k, c in enumerate(ls):
            got.append((c, t0 + (t1 - t0) * k / len(ls), t0 + (t1 - t0) * (k + 1) / len(ls)))
    sm = difflib.SequenceMatcher(None, [c for _, c in cap], [c for c, *_ in got], autojunk=False)
    hit = {}
    for blk in sm.get_matching_blocks():
        for j in range(blk.size):
            hit[blk.a + j] = got[blk.b + j]
    missed = 0
    for i, w in enumerate(words):
        own = [hit[k] for k, (wi, _) in enumerate(cap) if wi == i and k in hit]
        if own:
            w["t"], w["e"] = round(own[0][1], 3), round(own[-1][2], 3)
        else:
            missed += 1
    for i, w in enumerate(words):  # a word with no letter heard sits between its neighbours, and is reported
        if "t" not in w:
            lo = words[i - 1]["e"] if i else 0.0
            hi = next((x["t"] for x in words[i + 1:] if "t" in x), lo + 0.3)
            w["t"], w["e"] = round(lo, 3), round(hi, 3)
            print(f"  ! caption \"{w['w']}\" was not heard: timed from neighbours, check it")
    return missed


def by_position(words, heard, reel):
    """A Hindi voice with its caption in English letters: script.txt is spoken in Devanagari, caption.txt shows the same
    words in Roman, one for each spoken word, in order. So the n-th caption word takes the n-th spoken word's times.
    caption.pairs.txt shows each line beside the words it was timed to, to check by eye."""
    heard = [h for h in heard if letters(h[0])]  # a stray mark on its own is not a word
    if len(words) != len(heard):
        sys.exit(f"caption.txt has {len(words)} words, the voice {len(heard)}: a Hindi caption in English letters has "
                 "one word for each spoken word, in the same order (join or split words to match)")
    for w, h in zip(words, heard):
        w["t"], w["e"] = h[1], h[2]
    lines, i = [], 0
    for line in (reel / "caption.txt").read_text().splitlines():
        n = sum(1 for tok in line.split() if tok != "/" and letters(tok)) if line.strip() and line.strip()[0] not in "#=@" else 0
        if n:
            lines.append(f"{' '.join(w['w'] for w in words[i:i + n])}  |  {' '.join(h[0] for h in heard[i:i + n])}")
            i += n
    (reel / "caption.pairs.txt").write_text("\n".join(lines) + "\n")
    print(f"  Hindi: {len(words)} caption words timed to the spoken words in order; check {reel / 'caption.pairs.txt'}")
    return 0


def silences(voice, floor_db=-42, min_len=0.12):
    with wave.open(str(to_wav(voice, 16000))) as wf:
        x = np.frombuffer(wf.readframes(wf.getnframes()), np.int16).astype(np.float32) / 32768
    n = 160  # 10 ms
    rms = np.array([np.sqrt(np.mean(x[i:i + n] ** 2) + 1e-12) for i in range(0, len(x) - n, n)])
    quiet, out, start = 20 * np.log10(rms) < floor_db, [], None
    for i, q in enumerate(list(quiet) + [False]):
        if q and start is None:
            start = i
        elif not q and start is not None:
            if (i - start) * 0.01 >= min_len:
                out.append([round(start * 0.01, 2), round(i * 0.01, 2)])
            start = None
    return out, round(len(x) / 16000, 3)


def clamp_to_silences(words, sil, window=1.2):
    """Nobody speaks inside a silence. Recognisers stretch a sentence's last word into the gap after it and start
    the next sentence early; pull the words on each side back out, spreading the correction over about a second."""
    moved = 0
    for s0, s1 in sil:
        if s1 - s0 < 0.2:
            continue
        # words the recogniser placed over the gap: the ones up to a closing punctuation mark belong before it
        over = [i for i, w in enumerate(words) if w["t"] < s1 and w["e"] > s0]
        if not over:
            continue  # nothing was placed over this gap: nothing to pull out
        closing = [i for i in over if words[i]["w"][-1] in ".,!?;:。、！？；：」』؟،؛।"]
        mid = (s0 + s1) / 2
        cut = closing[-1] + 1 if closing else next((i for i in over if (words[i]["t"] + words[i]["e"]) / 2 >= mid), (over[-1] + 1) if over else 0)
        before, after = (words[:cut] if s0 > 0.05 else []), words[cut:]
        if before and before[-1]["e"] > s0 + 0.02:
            end, lo = before[-1]["e"], max(0.0, s0 - window)
            k = (s0 - lo) / (end - lo)
            for w in before:
                for key in ("t", "e"):
                    if w[key] > lo:
                        w[key] = round(lo + (w[key] - lo) * k, 3)
            moved += 1
        if after and after[0]["t"] < s1 - 0.02:
            start, hi = after[0]["t"], s1 + window / 2
            k = (hi - s1) / (hi - start)
            for w in after:
                for key in ("t", "e"):
                    if w[key] < hi:
                        w[key] = round(hi - (hi - w[key]) * k, 3)
            moved += 1
    return moved


if __name__ == "__main__":
    reel = ROOT / "reels" / sys.argv[1]
    voice = next((reel / f"voice{x}" for x in (".mp3", ".wav", ".m4a") if (reel / f"voice{x}").exists()), None)
    if not voice:
        sys.exit(f"no voice.mp3 / .wav / .m4a in {reel}")
    text = (reel / "caption.txt").read_text()
    v2 = False
    lang = reel_lang(reel)
    scenes, blocks, words = parse(text, lang)
    exact = reel / "voice.alignment.json"
    heard = from_alignment(exact) if exact.exists() else sys.exit("no voice.alignment.json: run voice.py first")
    print(f"{len(words)} caption words, {len(heard)} heard ({'exact timestamps' if exact.exists() else 'speech recognition, ±0.1 s'})")
    roman_hindi = (lang or "").lower().split("-")[0] == "hi" and not re.search(r"[\u0900-\u097f]", "".join(w["w"] for w in words))
    n_missed = match(words, heard) if english(lang) else by_position(words, heard, reel) if roman_hindi else match_letters(words, heard)  # every other language: letter by letter
    sil, dur = silences(voice)
    if roman_hindi:  # forced alignment of a Hindi take runs a sentence's last word on through the pause after it
        for w in words:
            w["e"] = min([w["e"]] + [round(s0, 3) for s0, _ in sil if w["t"] < s0 < w["e"]])
    if not exact.exists():
        print(f"  {clamp_to_silences(words, sil)} sentence edges pulled out of a silence")
    for a, b in zip(words, words[1:]):
        if b["t"] < a["t"]:
            sys.exit(f"word order broke between \"{a['w']}\" and \"{b['w']}\": the caption and the voice disagree too much")
    out = {"duration": dur, "silences": sil, "scenes": scenes, "blocks": blocks, "words": words}
    (reel / "words.json").write_text(json.dumps({"format": 2, **out} if v2 else out, ensure_ascii=False, indent=1))
    print(f"wrote {reel / 'words.json'}: {len(scenes)} scenes, {len(blocks)} blocks, {len(sil)} silences, {n_missed} spans to check, {dur} s")
