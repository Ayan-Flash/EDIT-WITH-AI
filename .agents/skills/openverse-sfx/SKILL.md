---
name: openverse-sfx
description: Search, download, normalize, verify, and attribute open-licensed sound effects (CC0 / CC-BY) via the Openverse Audio API (WordPress/openverse) into `sfx/` or a specific `videos/<slug>/audio/` directory. Use whenever adding, replacing, or re-hydrating SFX cleanly with proper licensing metadata.
---

# Openverse SFX Workflow (`tools/openverse_sfx.py`)

Uses Openverse's official Audio API (`https://api.openverse.org/v1/audio/`, powered by `WordPress/openverse`) with **zero API key required**, local FFmpeg normalization/trimming, `ffprobe` validation, `manifest.json` tracking, and automatic `ATTRIBUTION.md` credit generation.

## Common Commands

- **Search candidates (no downloads):**
  `python tools/openverse_sfx.py search "whoosh" --license cc0 --max-duration 2.5 --limit 8`
- **Download and normalize a specific Openverse result to `sfx/<name>.wav`:**
  `python tools/openverse_sfx.py fetch --id <uuid> --name whoosh --out-dir sfx`
- **Search and fetch top crisp match for a slot:**
  `python tools/openverse_sfx.py grab --query "ui pop" --name pop --license cc0,by --max-duration 1.5 --out-dir sfx`
- **Sync / re-hydrate the workspace's curated `sfx/manifest.json` on a fresh machine:**
  `python tools/openverse_sfx.py sync`
- **Bootstrap the default brand SFX library (`click`, `whoosh`, `pop`, `ding`, `typing`, `error`, `hit`, `boom`, `scratch`):**
  `python tools/openverse_sfx.py bootstrap`

## Licensing & Audio Hygiene

1. Default to `cc0` first, falling back to `cc0,by` (commercial-safe, never NC/ND/Sampling+) while writing complete credits into `sfx/ATTRIBUTION.md`.
2. Every fetched file is decoded/trimmed (silence trim + optional cap duration), normalized (`48 kHz`, clean loudness for SFX headroom `-18 LUFS` / `-1.5 dBTP`), and inspected via `ffprobe`.
3. Note: audio binaries (`*.wav`, `*.mp3`) stay gitignored; track `sfx/manifest.json` and `sfx/ATTRIBUTION.md` in git and re-hydrate with `python tools/openverse_sfx.py sync`.
