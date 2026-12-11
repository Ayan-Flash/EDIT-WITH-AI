---
name: lemo-opuscar
description: Direct and produce code-driven short films across 99 curated visual styles in 15 categories (impasto oil, watercolor, blueprint, exploded teardown, circuit board, 3D isometric, CRT ASCII, chalkboard, stick figure, Ukiyo-e, satellite briefing, etc.) using Canvas 2D, Three.js, WebGL2 post shaders, and deterministic timelines.
---

# Lemo-Opuscar

Workspace library location (`$LIB`): `skills/lemo-opuscar/`.

## Read Order Before Starting

1. `skills/lemo-opuscar/AGENTS.md` — 99 styles across 15 categories (`styles/<slug>/STYLE.md`), treatment-first rule, workflow.
2. `skills/lemo-opuscar/DIRECTOR.md` — Story, framing, sound/foley, rhythm, and pacing rules.
3. `skills/lemo-opuscar/TECHNIQUE.md` — Deterministic `window.render(t)` page contract, camera/post helpers, audio mix pipeline.
4. `skills/lemo-opuscar/core/README.md` — Exact CLI flags for `still.mjs`, `video.mjs`, `events.mjs`, `readcheck.mjs`, `core/audio/sfx.py`, `core/audio/sampler.py`.

## Running Tools Inside This Workspace

- Render key stills for inspection (set `LIB=skills/lemo-opuscar` or `cd skills/lemo-opuscar`):
  `node skills/lemo-opuscar/core/render/still.mjs <project_dir> 1.5 3.0`
- Render full video:
  `node skills/lemo-opuscar/core/render/video.mjs <project_dir> --fps 24 --workers 3`
- Check text readability holds:
  `node skills/lemo-opuscar/core/render/readcheck.mjs <project_dir>`
- Fetch specific reference demo source only if needed after writing `TREATMENT.md`:
  Keep all user films inside `videos/<slug>/` (never write inside `skills/lemo-opuscar/styles/`). Pair with workspace brand tokens in `brand/design.json` unless overridden by the chosen style.
