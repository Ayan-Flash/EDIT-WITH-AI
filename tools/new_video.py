"""Scaffold a new video project directory under videos/<slug>/."""

from __future__ import annotations

import argparse
import re
from pathlib import Path

from audio_utils import workspace_root


def slugify(value: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "-", value.strip().lower()).strip("-")
    if not slug:
        raise ValueError("Video name must contain alphanumeric characters.")
    return slug


def main() -> int:
    parser = argparse.ArgumentParser(description="Create a new video folder structure.")
    parser.add_argument("name", help="Video project slug, e.g. 'nextjs-cache-bug'")
    args = parser.parse_args()

    slug = slugify(args.name)
    root = workspace_root() / "videos" / slug
    for sub in ("audio", "assets", "renders"):
        (root / sub).mkdir(parents=True, exist_ok=True)

    script_file = root / "script.txt"
    if not script_file.exists():
        script_file.write_text("", encoding="utf-8")

    print(f"Created project at {root}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
