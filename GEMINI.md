# Workspace Rules

## Strict Project Isolation
- **Scope lock:** Operate strictly within this workspace directory. Never read, reference, import, or modify `brand/`, `design.md`, `design.json`, `about_me/`, `sfx/`, `videos/`, or `assets/` from any other folder or project on disk.
- **No global brand leakage:** Never write this project's design tokens, visual rules, voice, scripts, or creator context into user global configuration (`~/.gemini/` or `%USERPROFILE%\.gemini\`).
- **Other projects stay untouched:** Do not mix another project's style into this workspace or apply this workspace's style outside it.

## Project Context & Brand
- **First-run About Me check:** If `brand/about_me/` (`who_i_am.md`, `how_you_work.md`, `voice.md`, `competitors.md`) does not exist yet on this machine, run the `about-me` interview (or `.\setup.ps1`) to gather the creator's context before writing strategy, scripts, or thumbnails.
- Context: Read `brand/about_me/` before strategy, scripts, or thumbnails.
- Brand: Read `brand/design.md` and `brand/design.json` before any visual, thumbnail, or edit.
- Workflow: Follow step-by-step check-ins — confirm script beats, asset choices, and SFX before building each section.

## Workspace Skills & SFX Libraries
All studio skills live strictly inside this workspace (`.agents/skills/` for auto-discovery, full modules in `skills/` and `animation-skills/`):
- **Pixel Effects (`skills/pixelfx/`):** 244 procedural pixel-art VFX (`node skills/pixelfx/tools/list.mjs`, `node skills/pixelfx/tools/render.mjs`, `node skills/pixelfx/tools/act.mjs`).
- **Lemo-Opuscar (`skills/lemo-opuscar/`):** 99 film styles in 15 categories (`AGENTS.md`, `DIRECTOR.md`, `TECHNIQUE.md`, `core/render/*.mjs`).
- **Video Shotcraft (`skills/video-shotcraft/`):** 124 calibrated shot recipe cards, Ink Press template, `workbench/`, and `references/sound-design.md`.
- **Standalone HTML Loops (`skills/html-loops/`):** 6-second deterministic `window.seek(t)` templates (`graph`, `map-route`, `minimal-graphics`, `stick-figure`, `zack-d-films`).
- **3D Animation Skills (`animation-skills/`):** Multi-scene Three.js + Playwright rendering kits.
- **Openverse SFX (`tools/openverse_sfx.py`):** Open-licensed SFX importer via `https://api.openverse.org/v1/audio/` (`WordPress/openverse`), normalized into `sfx/` with `sfx/manifest.json` and `sfx/ATTRIBUTION.md`.
