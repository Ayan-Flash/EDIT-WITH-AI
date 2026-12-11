"""Shared audio, caption, and FFmpeg utilities for the video studio workspace."""

from __future__ import annotations

import json
import os
import shutil
import subprocess
from pathlib import Path
from typing import Iterable


def workspace_root() -> Path:
    return Path(__file__).resolve().parent.parent


def find_ffmpeg() -> str:
    """Locate ffmpeg executable on PATH or in WinGet packages."""
    found = shutil.which("ffmpeg")
    if found:
        return found

    local_app = os.environ.get("LOCALAPPDATA", "")
    if local_app:
        winget_dir = Path(local_app) / "Microsoft" / "WinGet"
        links_exe = winget_dir / "Links" / "ffmpeg.exe"
        if links_exe.exists():
            return str(links_exe)
        pkg_dir = winget_dir / "Packages"
        if pkg_dir.exists():
            for match in pkg_dir.glob("Gyan.FFmpeg*/*/bin/ffmpeg.exe"):
                return str(match)
            for match in pkg_dir.glob("Gyan.FFmpeg*/**/ffmpeg.exe"):
                return str(match)

    raise FileNotFoundError(
        "ffmpeg not found on PATH or WinGet. Restart terminal or install Gyan.FFmpeg."
    )


def ensure_ffmpeg_on_path() -> str:
    """Ensure ffmpeg's directory is prepended to PATH for Whisper and subprocesses."""
    ffmpeg_path = Path(find_ffmpeg())
    bin_dir = str(ffmpeg_path.parent)
    current_path = os.environ.get("PATH", "")
    if bin_dir not in current_path.split(os.pathsep):
        os.environ["PATH"] = f"{bin_dir}{os.pathsep}{current_path}"
    return str(ffmpeg_path)


def format_srt_time(ms: int) -> str:
    ms = max(0, int(ms))
    hours, rem = divmod(ms, 3_600_000)
    minutes, rem = divmod(rem, 60_000)
    seconds, millis = divmod(rem, 1_000)
    return f"{hours:02d}:{minutes:02d}:{seconds:02d},{millis:03d}"


def write_captions(words: list[dict], json_path: Path, srt_path: Path | None = None) -> None:
    """Write Remotion-compatible @remotion/captions JSON and optional SRT."""
    json_path.parent.mkdir(parents=True, exist_ok=True)
    json_path.write_text(json.dumps(words, indent=2, ensure_ascii=False), encoding="utf-8")

    if srt_path is not None:
        lines: list[str] = []
        chunk: list[dict] = []
        idx = 1

        def flush_chunk(items: list[dict]) -> None:
            nonlocal idx
            if not items:
                return
            start = format_srt_time(items[0]["startMs"])
            end = format_srt_time(items[-1]["endMs"])
            text = "".join(item["text"] for item in items).strip()
            lines.append(f"{idx}\n{start} --> {end}\n{text}\n")
            idx += 1

        for word in words:
            chunk.append(word)
            raw = word["text"].strip()
            if len(chunk) >= 6 or raw.endswith((".", "!", "?", ",")):
                flush_chunk(chunk)
                chunk = []
        flush_chunk(chunk)
        srt_path.write_text("\n".join(lines), encoding="utf-8")


def chars_to_remotion_words(
    characters: Iterable[str],
    starts_sec: Iterable[float],
    ends_sec: Iterable[float],
) -> list[dict]:
    """Group ElevenLabs character alignment arrays into Remotion Caption word tokens.

    Skips inline audio/emotion stage tags in square brackets (e.g. `[excited]`).
    """
    words: list[dict] = []
    buf: list[str] = []
    w_start_ms: int | None = None
    w_end_ms: int = 0
    leading_space = False
    in_bracket = False

    for ch, s_sec, e_sec in zip(characters, starts_sec, ends_sec):
        if ch == "[":
            if buf:
                prefix = " " if leading_space else ""
                words.append(
                    {
                        "text": prefix + "".join(buf),
                        "startMs": w_start_ms if w_start_ms is not None else round(s_sec * 1000),
                        "endMs": max(w_end_ms, (w_start_ms or round(s_sec * 1000)) + 20),
                        "timestampMs": w_start_ms if w_start_ms is not None else round(s_sec * 1000),
                        "confidence": 1.0,
                    }
                )
                buf = []
                w_start_ms = None
                leading_space = bool(words)
            in_bracket = True
            continue
        if in_bracket:
            if ch == "]":
                in_bracket = False
            continue

        s_ms = round(s_sec * 1000)
        e_ms = round(e_sec * 1000)
        if ch.isspace():
            if buf:
                prefix = " " if leading_space else ""
                words.append(
                    {
                        "text": prefix + "".join(buf),
                        "startMs": w_start_ms if w_start_ms is not None else s_ms,
                        "endMs": max(w_end_ms, (w_start_ms or s_ms) + 20),
                        "timestampMs": w_start_ms if w_start_ms is not None else s_ms,
                        "confidence": 1.0,
                    }
                )
                buf = []
                w_start_ms = None
                leading_space = True
            elif words:
                leading_space = True
        else:
            if w_start_ms is None:
                w_start_ms = s_ms
            w_end_ms = e_ms
            buf.append(ch)

    if buf:
        prefix = " " if leading_space else ""
        words.append(
            {
                "text": prefix + "".join(buf),
                "startMs": w_start_ms if w_start_ms is not None else 0,
                "endMs": max(w_end_ms, (w_start_ms or 0) + 20),
                "timestampMs": w_start_ms if w_start_ms is not None else 0,
                "confidence": 1.0,
            }
        )
    return words


def normalize_audio(input_path: Path, output_path: Path) -> None:
    """Normalize audio to YouTube target (-14 LUFS, -1.5 dBTP, 48 kHz)."""
    ffmpeg = ensure_ffmpeg_on_path()
    output_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        ffmpeg,
        "-y",
        "-i",
        str(input_path),
        "-af",
        "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-ar",
        "48000",
        str(output_path),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
