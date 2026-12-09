"""Convert Remotion words.json / words_tight.json into 1-3 word 3D-engine CAPTIONS array."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


def group_captions(words: list[dict], max_words: int = 3, max_chars: int = 18) -> list[list]:
    groups: list[list] = []
    buf: list[dict] = []

    def flush(next_start_ms: int | None) -> None:
        if not buf:
            return
        start_s = round(buf[0]["startMs"] / 1000.0, 2)
        end_ms = buf[-1]["endMs"]
        text = " ".join(w["text"].strip() for w in buf)
        if next_start_ms is None or (next_start_ms - end_ms) > 350:
            groups.append([start_s, text, round((end_ms + 180) / 1000.0, 2)])
        else:
            groups.append([start_s, text])
        buf.clear()

    for idx, w in enumerate(words):
        token = w["text"].strip()
        if not token:
            continue
        if buf:
            gap = w["startMs"] - buf[-1]["endMs"]
            cur_len = sum(len(x["text"].strip()) for x in buf) + len(buf)
            if len(buf) >= max_words or cur_len + len(token) > max_chars or gap > 320:
                flush(w["startMs"])
        buf.append(w)
        if token.endswith((".", "!", "?", ",")):
            next_ms = words[idx + 1]["startMs"] if idx + 1 < len(words) else None
            flush(next_ms)

    flush(None)
    return groups


def main() -> int:
    parser = argparse.ArgumentParser(description="Format words.json into zach-d-films CAPTIONS JS.")
    parser.add_argument("words_json", type=Path)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()

    words = json.loads(args.words_json.read_text(encoding="utf-8"))
    caps = group_captions(words)
    dur = round((words[-1]["endMs"] + 600) / 1000.0, 2) if words else 0.0
    out_txt = f"export const DURATION = {dur};\nexport const CAPTIONS = {json.dumps(caps, ensure_ascii=False)};\n"
    if args.out:
        args.out.write_text(out_txt, encoding="utf-8")
    else:
        print(out_txt)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
