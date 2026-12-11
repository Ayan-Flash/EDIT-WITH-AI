# EDIT-WITH-AI — Code-First Video & 3D Motion Studio

Create scripted YouTube videos and 9:16 Reels with AI voiceovers (**ElevenLabs** or free **`edge-tts`**), word-level caption sync, **Remotion** motion graphics, and **Three.js 3D animations** (`claude-animation-skills`).

## Features
- **Voice & Captions (`tools/`):**
  - `voiceover.py`: Generate MP3 narration + word-level `words.json` + `captions.srt` via ElevenLabs (`/with-timestamps`) or unlimited free `edge-tts`.
  - `tighten.py`: Trim overly long pauses while remapping exact word timestamps and normalizing to `-14 LUFS` via FFmpeg.
  - `transcribe.py`: Local `openai-whisper` word-level timestamp extractor for custom voice recordings.
  - `captions_to_js.py`: Formats `words_tight.json` into 1–3 word captions for the 3D engine.
- **2D / Kinetic Brand Engine (`src/`):** Remotion v4 compositions wired to `brand/design.json` tokens and local `@fontsource` typography (`Bricolage Grotesque`, `DM Sans`, `Fira Code`).
- **3D Cartoon / Technical Explainer Engine (`animation-skills/`):** Integrated `claude-animation-skills` (`/zach-d-films`, `/stick-figure`, `/map-route`, `/breakdown`, `/graph`, etc.) with Three.js WebGL, ACES Filmic lighting, Bokeh DoF, UnrealBloom, and Playwright rendering.
- **Expanded Skill Libraries (`skills/` & `.agents/skills/`):**
  - **Pixel Effects (`skills/pixelfx/`):** 244 procedural pixel-art VFX & sprite-sheet renders (`node skills/pixelfx/tools/list.mjs`, `render.mjs`, `act.mjs`).
  - **Lemo-Opuscar (`skills/lemo-opuscar/`):** 99 curated visual film styles across 15 categories (`AGENTS.md`, `DIRECTOR.md`, `TECHNIQUE.md`, `core/render/*.mjs`).
  - **Video Shotcraft (`skills/video-shotcraft/`):** 124 calibrated Remotion shot recipe cards, Ink Press template, and multi-track workbench (`workbench/scripts/open.mjs`).
  - **HTML Loop Skills (`skills/html-loops/`):** 6-second deterministic `window.seek(t)` standalone Canvas/Three.js explainers (`graph`, `map-route`, `minimal-graphics`, `stick-figure`, `zack-d-films`).
- **Openverse SFX Pipeline (`tools/openverse_sfx.py`):** Searches, downloads, normalizes (48 kHz WAV via FFmpeg), verifies (`ffprobe`), and logs attributions (`sfx/manifest.json`, `sfx/ATTRIBUTION.md`) using the Openverse Audio API (`WordPress/openverse`).

## Setup on a New Windows PC

```powershell
git clone https://github.com/Ayan-Flash/EDIT-WITH-AI.git
cd EDIT-WITH-AI
.\setup.ps1
```

During setup, `setup.ps1`:
1. Installs FFmpeg, Python TTS/Whisper/audio libraries, Remotion dependencies, `animation-skills/kit`, and `skills/lemo-opuscar` Playwright/Three dependencies.
2. Syncs the curated Openverse SFX pack into `sfx/` from `sfx/manifest.json`.
3. Creates a local `.env` from `.env.example` (gitignored) and optionally saves your `ELEVENLABS_API_KEY`.
4. Prompts once for your local **`brand/about_me/`** creator context (`who_i_am.md`, `how_you_work.md`, `voice.md`, `competitors.md`), kept gitignored so personal details never leak to Git.

## Quick Commands

```powershell
# Scaffold a new video folder
python tools/new_video.py my-topic

# Search, download, or sync Openverse SFX
python tools/openverse_sfx.py search "whoosh" --license cc0 --max-duration 2.5
python tools/openverse_sfx.py grab --query "ui pop" --name pop --out-dir sfx
python tools/openverse_sfx.py sync

# Search or render procedural Pixel Effects sprite sheets
node skills/pixelfx/tools/list.mjs frost
node skills/pixelfx/tools/render.mjs ice/frost-nova --sheet

# Generate AI voiceover (free edge-tts or ElevenLabs)
python tools/voiceover.py --provider edge --script videos/my-topic/script.txt --out videos/my-topic/audio/voice.mp3 --normalize
python tools/voiceover.py --provider elevenlabs --voice Chris --script videos/my-topic/script.txt --out videos/my-topic/audio/voice.mp3 --normalize

# Tighten pauses & normalize loudness
python tools/tighten.py videos/my-topic/audio

# Typecheck & preview Remotion Studio
npm run check
npm run studio

# Render 3D scene stills or MP4
node videos/flight-card-payments/engine/render.mjs stills 1.5,19.2 videos/flight-card-payments/stills
node videos/flight-card-payments/engine/render.mjs video out.mp4 30
```
