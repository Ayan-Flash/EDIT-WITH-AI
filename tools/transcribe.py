"""Transcribe any voiceover audio with Whisper into Remotion-ready words.json and captions.srt."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from audio_utils import ensure_ffmpeg_on_path, write_captions


def main() -> int:
    parser = argparse.ArgumentParser(description="Extract word timestamps via Whisper.")
    parser.add_argument("audio", type=Path, help="Path to audio/video file.")
    parser.add_argument("--script", type=Path, help="Optional script file for prompt hints.")
    parser.add_argument("--model", default="base.en", help="Whisper model (tiny.en, base.en, small.en).")
    parser.add_argument("--out-dir", type=Path, help="Output folder (defaults to audio parent).")
    args = parser.parse_args()

    ensure_ffmpeg_on_path()
    import whisper

    audio_path = args.audio.resolve()
    out_dir = (args.out_dir or audio_path.parent).resolve()

    initial_prompt = None
    if args.script and args.script.exists():
        initial_prompt = args.script.read_text(encoding="utf-8").strip()[:900]

    model = whisper.load_model(args.model)
    result = model.transcribe(
        str(audio_path),
        word_timestamps=True,
        initial_prompt=initial_prompt,
        fp16=False,
    )

    words: list[dict] = []
    for seg in result.get("segments", []):
        for w in seg.get("words", []):
            token = w.get("word", "")
            if not token.strip():
                continue
            start_ms = round(float(w["start"]) * 1000)
            end_ms = round(float(w["end"]) * 1000)
            text = token if words else token.lstrip()
            words.append(
                {
                    "text": text,
                    "startMs": start_ms,
                    "endMs": max(end_ms, start_ms + 20),
                    "timestampMs": start_ms,
                    "confidence": round(float(w.get("probability", 1.0)), 3),
                }
            )

    words_json = out_dir / "words.json"
    srt_path = out_dir / "captions.srt"
    write_captions(words, words_json, srt_path)
    print(f"Transcribed {len(words)} words -> {words_json}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
