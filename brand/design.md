# Brand Design System
Updated: 2026-12-09

## Personality
- **Sharp, Playful, High-craft** — clean developer precision balanced with witty gaming/meme energy.

## Colors
- **Background (`#F4F2EC` · Warm Chalk Paper):** Crisp light editorial canvas (subtle dot grain optional) that stands apart from generic dark-mode tech channels.
- **Text (`#1E192E` · Deep Plum Ink):** 15.21:1 WCAG AAA contrast on `#F4F2EC`; ties dark typography subtly to the violet accent.
- **Primary Accent (`#6D28D9` · Hyper Violet):** 6.35:1 contrast on `#F4F2EC`; used for focal words, active caption highlights, badges, and markers.
- **Secondary Accent (`#0D9488` · Crisp Teal):** Allowed ONLY for multi-series charts, code diffs, and secondary diagram nodes (3.34:1 contrast on `#F4F2EC` — keep off small body text).

## Typography (Google Fonts)
- **Title (`Bricolage Grotesque`):** Playful yet sharp editorial character for thumbnails and big word screens.
- **Body / Captions (`DM Sans`):** Crisp geometric readability at speed (`caption_size: 56`).
- **Mono (`Fira Code`):** Code blocks, CLI commands, URLs, and tool names.
- **Big Text Style:** Flat color (`#1E192E`) with one key word highlighted in `#6D28D9`.

## Thumbnails
- **Hybrid by format:** No face (Warm Chalk `#F4F2EC` UI/code/diagram focal) for tech explainers & tutorials; gameplay focal for gaming edits.
- **Word limit:** Max 3–4 words in `Bricolage Grotesque`.

## Captions
- **On (format-dependent style):** Switch between **1-line with Hyper Violet (`#6D28D9`) word highlight** (fast cuts, gaming, Shorts/Reels) and **2-line static high-contrast pill** (`#1E192E` pill, `#FFFFFF` text) for denser technical explanations.
- **Position:** Safe lower-third (`"bottom"`, kept at `y <= 760` on 1920×1080 / above the bottom 30% so the YouTube player bar never covers text).

## Sound
- **Music (`false` default):** Dry voice + crisp SFX by default for maximum technical clarity; subtle low-level ducked music (`-28` to `-32 LUFS`) allowed on storytelling or gaming edits when the mood calls for it.
- **Loudness & spacing:** Voice always sits on top (`-14 LUFS`, `-1.5 dBTP`); one SFX at a time (`>= 0.35 s` gap).
- **Planned SFX in `sfx/` (currently empty — add owned or royalty-free Pixabay/Mixkit `.wav`/`.mp3` files before building edits):** `click`, `whoosh`, `pop`, `ding`, `typing`, `error`, `hit`, `boom`, `scratch`.

## Pace & Formats
- **Pace (`max_hold: 3.0` s):** Fast kinetic — new visual change every 1.5–2 s; no static hold over `3.0` s (except active screen recordings showing real movement).
- **Formats:**
  - *Tech Explainers & Coding/Dev-Tool Tutorials:* Warm Chalk (`#F4F2EC`) canvas, UI/code frames, diagrams, `Fira Code` callouts.
  - *Gaming Edits & Shorts/Reels:* Full-bleed gameplay/footage with Hyper Violet (`#6D28D9`) + Crisp Teal (`#0D9488`) overlays and 1-line word-highlight captions.

## Never
- Stock-photo people, corporate clip-art, or generic "AI slop" templates.
- Fake or placeholder numbers, dates, metrics, or UI text.
- Clips cut from another creator's video (unless explicitly credited commentary).
- Leaving browser chrome, taskbars, or OBS pop-ups visible in screen captures.
