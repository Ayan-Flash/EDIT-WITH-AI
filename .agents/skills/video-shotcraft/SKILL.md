---
name: video-shotcraft
description: Create cinematic Remotion product promos and single motion shots using 124 calibrated shot recipe cards, the Ink Press template, real UI captures, beat-synced timelines, sound design guidelines, and Freesound/Openverse SFX sourcing.
---

# Video Shotcraft

Workspace library location: `skills/video-shotcraft/` (full workflow at `skills/video-shotcraft/SKILL.md`).

## Key Modules

- **Shot Recipe Cards (124 cards / 150 shots):** `skills/video-shotcraft/references/shots/` and JSON index `skills/video-shotcraft/gallery/api/library.json`. Always read both the `.md` recipe card and its referenced TSX demo in `skills/video-shotcraft/demos/`.
- **Ink Press Remotion Template:** `skills/video-shotcraft/template/` (see `template/TEMPLATE.md`).
- **Guides:** `references/pipeline.md`, `references/guided-free-creation.md`, `references/aesthetic-rules.md`, `references/sound-design.md`, `references/music-beat-sync.md`, `references/final-review.md`.
- **Reusable Remotion Components:** `skills/video-shotcraft/assets/lib/` (`ClipCard`, `PageCam`, `DigitRoll`, `FlashCut`, `Caption`, `VerticalTicker`, `helpers/*`).
- **SFX Sourcing:**
  - Workspace Openverse CLI (`WordPress/openverse` API, no key required): `python tools/openverse_sfx.py ...`
  - Upstream Freesound CLI: `python skills/video-shotcraft/assets/scripts/sfx-source.py search "<query>" --license by --max-duration 3`
- **Multi-track Workbench:** `node skills/video-shotcraft/workbench/scripts/open.mjs <video_project_dir>` (launches on port `5198` with `BypassSandbox: true`).
