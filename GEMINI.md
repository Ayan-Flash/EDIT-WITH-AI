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
