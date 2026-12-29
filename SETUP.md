# Setup

For the AI agent. Do this once, and tell the user in one line what is happening.

## 1. The tools

Mac or Linux:

```bash
sh scripts/bootstrap.sh
```

Windows, in PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/bootstrap.ps1
```

It checks Node, or puts a copy in this folder, and gets the packages and ffmpeg. Nothing is installed outside this folder except uv, a small tool that runs the Python scripts.
If it put Node in the folder, begin later commands with `export PATH="$PWD/.keyframes/bin:$PATH"`.

## 2. A test picture

This needs no key. The example already has its voice.

```bash
FV_NO_CACHE=1 node engine/full-visual/render.mjs example --gl angle --stills 9.6
```

The first time it also downloads a small Chrome, about 140 MB. Open the picture in `engine/full-visual/reels/example/stills/` and show it to the user.
If a permission or sandbox error stops Chrome, ask the user to allow this command to run outside the sandbox.

## 3. The voice key

Only the voice needs it. The user needs an ElevenLabs account. The free plan does not allow commercial use, and its key cannot use Voice Library voices.

Run this. It opens a page where the user signs in, and it saves the key in this folder:

```bash
npx -y @elevenlabs/cli@1.8.0 onboard init --env-path .env.local
```

If that fails, make a file `.env.local` with the one line `ELEVENLABS_API_KEY=`, open it for the user, and ask them to paste the key after the `=` and save.
Never ask for the key in chat.

## 4. Done

Say: "Ready. Tell me a subject for your first video."
