"""Trim overly long pauses and optionally adjust pacing while preserving exact word timestamps."""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
import tempfile
from pathlib import Path

from audio_utils import ensure_ffmpeg_on_path, write_captions


def build_keep_segments(
    words: list[dict],
    total_ms: int,
    max_gap_ms: int = 300,
    target_gap_ms: int = 180,
) -> tuple[list[tuple[int, int]], list[dict]]:
    """Compute kept [startMs, endMs] audio spans and remapped word timestamps."""
    if not words:
        return [(0, total_ms)], []

    cuts: list[tuple[int, int]] = []
    for i in range(len(words) - 1):
        end_prev = words[i]["endMs"]
        start_next = words[i + 1]["startMs"]
        gap = start_next - end_prev
        if gap > max_gap_ms:
            trim = gap - target_gap_ms
            cut_start = end_prev + 60
            cut_end = cut_start + trim
            if cut_end < start_next - 40:
                cuts.append((cut_start, cut_end))

    keep: list[tuple[int, int]] = []
    cursor = 0
    for c_start, c_end in cuts:
        if c_start > cursor:
            keep.append((cursor, c_start))
        cursor = c_end
    if cursor < total_ms:
        keep.append((cursor, total_ms))

    def remap_ms(t: int) -> int:
        removed = 0
        for c_start, c_end in cuts:
            if t >= c_end:
                removed += c_end - c_start
            elif t > c_start:
                removed += t - c_start
        return max(0, t - removed)

    remapped: list[dict] = []
    for w in words:
        s = remap_ms(w["startMs"])
        e = max(s + 20, remap_ms(w["endMs"]))
        remapped.append(
            {
                "text": w["text"],
                "startMs": s,
                "endMs": e,
                "timestampMs": s,
                "confidence": w.get("confidence", 1.0),
            }
        )
    return keep, remapped


def get_duration_ms(audio_path: Path) -> int:
    ffmpeg = ensure_ffmpeg_on_path()
    ffprobe = str(Path(ffmpeg).with_name("ffprobe.exe"))
    if not Path(ffprobe).exists():
        ffprobe = "ffprobe"
    out = subprocess.check_output(
        [
            ffprobe,
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(audio_path),
        ],
        text=True,
    ).strip()
    return round(float(out) * 1000)


def main() -> int:
    parser = argparse.ArgumentParser(description="Tighten long pauses and remap words.json.")
    parser.add_argument("audio_dir", type=Path, help="Folder containing voice.mp3 and words.json")
    parser.add_argument("--tempo", type=float, default=1.06, help="Playback tempo multiplier (default 1.06)")
    parser.add_argument("--max-gap-ms", type=int, default=300)
    parser.add_argument("--target-gap-ms", type=int, default=180)
    args = parser.parse_args()

    ffmpeg = ensure_ffmpeg_on_path()
    audio_dir = args.audio_dir.resolve()
    src_mp3 = audio_dir / "voice.mp3"
    words_path = audio_dir / "words.json"
    out_mp3 = audio_dir / "voice_tight.mp3"
    out_words = audio_dir / "words_tight.json"
    out_srt = audio_dir / "captions_tight.srt"

    words = json.loads(words_path.read_text(encoding="utf-8"))
    total_ms = get_duration_ms(src_mp3)
    keep, remapped = build_keep_segments(words, total_ms, args.max_gap_ms, args.target_gap_ms)

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)
        src_wav = tmp / "source.wav"
        subprocess.run(
            [ffmpeg, "-y", "-i", str(src_mp3), "-ar", "48000", "-ac", "1", str(src_wav)],
            check=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        seg_files: list[Path] = []
        for idx, (start_ms, end_ms) in enumerate(keep):
            seg_wav = tmp / f"seg_{idx:03d}.wav"
            dur_s = max(0.03, (end_ms - start_ms) / 1000.0)
            fade_d = min(0.012, dur_s / 3.0)
            af = f"afade=t=in:st=0:d={fade_d:.4f},afade=t=out:st={max(0.0, dur_s - fade_d):.4f}:d={fade_d:.4f}"
            subprocess.run(
                [
                    ffmpeg,
                    "-y",
                    "-ss",
                    f"{start_ms / 1000.0:.4f}",
                    "-to",
                    f"{end_ms / 1000.0:.4f}",
                    "-i",
                    str(src_wav),
                    "-af",
                    af,
                    str(seg_wav),
                ],
                check=True,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
            )
            seg_files.append(seg_wav)

        concat_txt = tmp / "concat.txt"
        concat_txt.write_text(
            "\n".join(f"file '{p.as_posix()}'" for p in seg_files), encoding="utf-8"
        )
        filters = [f"atempo={args.tempo:.4f}"] if abs(args.tempo - 1.0) > 0.001 else []
        filters.append("loudnorm=I=-14:TP=-1.5:LRA=11")
        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_txt),
                "-af",
                ",".join(filters),
                "-ar",
                "48000",
                "-b:a",
                "192k",
                str(out_mp3),
            ],
            check=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )

    final_words: list[dict] = []
    for w in remapped:
        s = round(w["startMs"] / args.tempo)
        e = max(s + 20, round(w["endMs"] / args.tempo))
        final_words.append(
            {
                "text": w["text"],
                "startMs": s,
                "endMs": e,
                "timestampMs": s,
                "confidence": w["confidence"],
            }
        )

    write_captions(final_words, out_words, out_srt)
    new_ms = get_duration_ms(out_mp3)
    wpm = len(final_words) / (new_ms / 60000.0)
    print(f"Tightened: {total_ms / 1000:.2f}s -> {new_ms / 1000:.2f}s ({wpm:.0f} WPM)")
    print(f"Output: {out_mp3}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
