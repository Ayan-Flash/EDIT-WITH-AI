"""Generate AI voiceovers + Remotion word-level captions via ElevenLabs, Edge TTS, or Gemini TTS."""

from __future__ import annotations

import argparse
import asyncio
import base64
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from dotenv import load_dotenv

from audio_utils import (
    chars_to_remotion_words,
    ensure_ffmpeg_on_path,
    normalize_audio,
    workspace_root,
    write_captions,
)

DEFAULT_ELEVEN_VOICE = "Chris"
DEFAULT_ELEVEN_MODEL = "eleven_v4"
DEFAULT_EDGE_VOICE = "en-US-AndrewMultilingualNeural"


def load_env() -> None:
    env_path = workspace_root() / ".env"
    if env_path.exists():
        load_dotenv(env_path)


def resolve_eleven_voice_id(client, voice_arg: str) -> str:
    """Accept either an exact ElevenLabs voice_id or a voice display name prefix."""
    voices = client.voices.get_all().voices
    for v in voices:
        if v.voice_id == voice_arg:
            return v.voice_id
    lowered = voice_arg.strip().lower()
    for v in voices:
        if v.name and v.name.lower().startswith(lowered):
            return v.voice_id
    available = ", ".join(f"{v.name.split(' - ')[0]} ({v.voice_id})" for v in voices[:10])
    raise ValueError(f"ElevenLabs voice '{voice_arg}' not found. Try one of: {available}")


def generate_elevenlabs(
    text: str,
    out_mp3: Path,
    voice_arg: str,
    model_id: str,
    stability: float,
    similarity: float,
    style: float,
    speed: float,
    previous_text: str | None = None,
    next_text: str | None = None,
) -> list[dict]:
    from elevenlabs.client import ElevenLabs
    from elevenlabs.types import VoiceSettings

    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("ELEVENLABS_API_KEY is missing in .env or environment.")

    client = ElevenLabs(api_key=api_key)
    voice_id = resolve_eleven_voice_id(client, voice_arg)

    kwargs = {
        "voice_id": voice_id,
        "text": text,
        "model_id": model_id,
        "output_format": "mp3_44100_128",
        "voice_settings": VoiceSettings(
            stability=stability,
            similarity_boost=similarity,
            style=style,
            speed=speed,
            use_speaker_boost=True,
        ),
    }
    if previous_text:
        kwargs["previous_text"] = previous_text
    if next_text:
        kwargs["next_text"] = next_text

    resp = client.text_to_speech.convert_with_timestamps(**kwargs)

    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    out_mp3.write_bytes(base64.b64decode(resp.audio_base_64))

    align = resp.alignment or resp.normalized_alignment
    if align is None:
        return []
    return chars_to_remotion_words(
        align.characters,
        align.character_start_times_seconds,
        align.character_end_times_seconds,
    )


def _ffprobe_duration_ms(path: Path) -> int:
    ffmpeg = ensure_ffmpeg_on_path()
    ffprobe = Path(ffmpeg).with_name("ffprobe.exe" if os.name == "nt" else "ffprobe")
    cmd = [
        str(ffprobe if ffprobe.exists() else "ffprobe"),
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(path),
    ]
    dur_s = float(subprocess.check_output(cmd, text=True).strip())
    return round(dur_s * 1000)


def _strip_stage_tags(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"\[[^\]]+\]", "", text)).strip()


def _apply_display_replacements(words: list[dict], replacements: dict[str, str] | None) -> list[dict]:
    """Optional caption display replacements (e.g. map spoken '@parot' words cleanly)."""
    if not replacements:
        return words
    out = []
    for w in words:
        item = dict(w)
        stripped = item["text"].strip()
        prefix = " " if item["text"].startswith(" ") else ""
        for old, new in replacements.items():
            if stripped.lower() == old.lower():
                item["text"] = f"{prefix}{new}"
        out.append(item)
    return out


def generate_expressive_beats(
    beats_json_path: Path,
    out_mp3: Path,
    voice_arg: str,
    model_id: str,
    default_stability: float,
    default_similarity: float,
    default_style: float,
    default_speed: float,
) -> tuple[list[dict], list[dict]]:
    """Synthesize expressive beat-by-beat audio with intentional dramatic gaps."""
    spec = json.loads(beats_json_path.read_text(encoding="utf-8"))
    beats = spec.get("beats") or spec
    if not isinstance(beats, list) or not beats:
        raise ValueError(f"Expected non-empty beat list in {beats_json_path}")

    ffmpeg = ensure_ffmpeg_on_path()
    voice_choice = spec.get("voice") or voice_arg
    model_choice = spec.get("model") or model_id

    clean_texts = [_strip_stage_tags(b["text"]) for b in beats]
    all_words: list[dict] = []
    beat_timings: list[dict] = []

    with tempfile.TemporaryDirectory(prefix="expressive_vo_") as tmp:
        tmp_dir = Path(tmp)
        concat_parts: list[Path] = []
        cursor_ms = 0

        for idx, beat in enumerate(beats):
            raw_mp3 = tmp_dir / f"beat_{idx:02d}.mp3"
            wav_seg = tmp_dir / f"beat_{idx:02d}.wav"
            prev_txt = clean_texts[idx - 1] if idx > 0 else None
            next_txt = clean_texts[idx + 1] if idx + 1 < len(clean_texts) else None

            seg_words = generate_elevenlabs(
                text=beat["text"],
                out_mp3=raw_mp3,
                voice_arg=voice_choice,
                model_id=model_choice,
                stability=float(beat.get("stability", default_stability)),
                similarity=float(beat.get("similarity", default_similarity)),
                style=float(beat.get("style", default_style)),
                speed=float(beat.get("speed", default_speed)),
                previous_text=prev_txt,
                next_text=next_txt,
            )

            # Decode & trim only dead digital tail silence (> -50 dB) so beat gap stays exact
            subprocess.run(
                [
                    ffmpeg,
                    "-y",
                    "-i",
                    str(raw_mp3),
                    "-af",
                    "areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse",
                    "-ar",
                    "48000",
                    "-ac",
                    "2",
                    "-c:a",
                    "pcm_s16le",
                    str(wav_seg),
                ],
                check=True,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
            )

            seg_dur_ms = _ffprobe_duration_ms(wav_seg)
            if seg_dur_ms < 100:
                subprocess.run(
                    [ffmpeg, "-y", "-i", str(raw_mp3), "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(wav_seg)],
                    check=True,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                )
                seg_dur_ms = _ffprobe_duration_ms(wav_seg)

            beat_words = _apply_display_replacements(seg_words, beat.get("displayReplacements"))
            # Merge multi-word caption replacements if specified as replacePhrase -> replacement
            phrase_map = beat.get("replacePhrases") or {}
            if phrase_map and beat_words:
                joined_pairs = list(phrase_map.items())
                merged: list[dict] = []
                i = 0
                while i < len(beat_words):
                    matched = False
                    for src_phrase, dst_token in joined_pairs:
                        tokens = src_phrase.split()
                        if i + len(tokens) <= len(beat_words):
                            cand = [beat_words[i + j]["text"].strip().lower().strip(".,!?") for j in range(len(tokens))]
                            if cand == [t.lower() for t in tokens]:
                                prefix = " " if (i > 0 or all_words) else ""
                                merged.append(
                                    {
                                        "text": f"{prefix}{dst_token}",
                                        "startMs": beat_words[i]["startMs"],
                                        "endMs": beat_words[i + len(tokens) - 1]["endMs"],
                                        "timestampMs": beat_words[i]["startMs"],
                                        "confidence": 1.0,
                                    }
                                )
                                i += len(tokens)
                                matched = True
                                break
                    if not matched:
                        merged.append(beat_words[i])
                        i += 1
                beat_words = merged

            for w_idx, w in enumerate(beat_words):
                txt = w["text"]
                if not all_words and w_idx == 0:
                    txt = txt.lstrip()
                elif all_words and w_idx == 0 and not txt.startswith(" "):
                    txt = " " + txt
                local_start = max(0, min(int(w["startMs"]), max(0, seg_dur_ms - 25)))
                local_end = max(local_start + 20, min(int(w["endMs"]), seg_dur_ms))
                all_words.append(
                    {
                        "text": txt,
                        "startMs": cursor_ms + local_start,
                        "endMs": cursor_ms + local_end,
                        "timestampMs": cursor_ms + local_start,
                        "confidence": w.get("confidence", 1.0),
                    }
                )

            concat_parts.append(wav_seg)
            pause_ms = int(beat.get("pauseAfterMs", 280))
            if pause_ms > 0:
                gap_wav = tmp_dir / f"gap_{idx:02d}.wav"
                subprocess.run(
                    [
                        ffmpeg,
                        "-y",
                        "-f",
                        "lavfi",
                        "-i",
                        "anullsrc=r=48000:cl=stereo",
                        "-t",
                        f"{pause_ms / 1000.0:.3f}",
                        "-c:a",
                        "pcm_s16le",
                        str(gap_wav),
                    ],
                    check=True,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                )
                concat_parts.append(gap_wav)

            beat_end_ms = cursor_ms + seg_dur_ms + pause_ms
            beat_timings.append(
                {
                    "id": beat.get("id", f"beat_{idx + 1}"),
                    "startMs": cursor_ms,
                    "speechEndMs": cursor_ms + seg_dur_ms,
                    "endMs": beat_end_ms,
                    "pauseAfterMs": pause_ms,
                }
            )
            cursor_ms = beat_end_ms
            print(f"[beat {idx + 1}/{len(beats)}] {beat.get('id', idx)}  speech={seg_dur_ms}ms  pause={pause_ms}ms")

        list_file = tmp_dir / "concat.txt"
        list_file.write_text(
            "\n".join(f"file '{p.as_posix()}'" for p in concat_parts),
            encoding="utf-8",
        )
        out_mp3.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(list_file),
                "-c:a",
                "libmp3lame",
                "-b:a",
                "192k",
                str(out_mp3),
            ],
            check=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )

    return all_words, beat_timings


async def _generate_edge_async(
    text: str,
    out_mp3: Path,
    voice: str,
    rate: str,
    pitch: str,
) -> list[dict]:
    import edge_tts

    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    communicate = edge_tts.Communicate(
        text, voice=voice, rate=rate, pitch=pitch, boundary="WordBoundary"
    )
    words: list[dict] = []
    with out_mp3.open("wb") as audio_file:
        async for chunk in communicate.stream():
            ctype = chunk["type"]
            if ctype == "audio":
                audio_file.write(chunk["data"])
            elif ctype == "WordBoundary":
                start_ms = round(chunk["offset"] / 10_000)
                dur_ms = round(chunk["duration"] / 10_000)
                prefix = " " if words else ""
                words.append(
                    {
                        "text": prefix + chunk["text"],
                        "startMs": start_ms,
                        "endMs": start_ms + max(dur_ms, 20),
                        "timestampMs": start_ms,
                        "confidence": 1.0,
                    }
                )
    return words


def print_quota() -> None:
    from elevenlabs.client import ElevenLabs

    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("ELEVENLABS_API_KEY is missing in .env")
    client = ElevenLabs(api_key=api_key)
    sub = client.user.subscription.get()
    used = sub.character_count
    limit = sub.character_limit
    print(f"ElevenLabs tier={sub.tier} used={used}/{limit} remaining={limit - used}")


def list_voices(provider: str) -> None:
    if provider == "elevenlabs":
        from elevenlabs.client import ElevenLabs

        api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
        if not api_key:
            raise RuntimeError("ELEVENLABS_API_KEY is missing in .env")
        client = ElevenLabs(api_key=api_key)
        for v in client.voices.get_all().voices:
            labels = v.labels or {}
            accent = labels.get("accent", "")
            use_case = labels.get("use_case", "")
            print(f"{v.voice_id} | {v.name} | {accent} | {use_case}")
    elif provider == "edge":
        import edge_tts

        async def _list() -> None:
            voices = await edge_tts.list_voices()
            for v in voices:
                if v.get("Locale", "").startswith("en-"):
                    print(f"{v['ShortName']} | {v['Gender']} | {v['Locale']}")

        asyncio.run(_list())


def main() -> int:
    load_env()
    parser = argparse.ArgumentParser(description="Generate AI voiceover and word timestamps.")
    parser.add_argument("--provider", choices=["elevenlabs", "edge"], default="elevenlabs")
    parser.add_argument("--text", help="Direct narration text.")
    parser.add_argument("--script", type=Path, help="Path to script .txt file.")
    parser.add_argument("--beats-json", type=Path, help="Multi-beat expressive JSON script with tone tags and pauseAfterMs.")
    parser.add_argument("--out", type=Path, help="Output audio path (e.g. videos/demo/audio/voice.mp3).")
    parser.add_argument("--voice", help="Voice name/ID (provider-specific).")
    parser.add_argument("--model", default=DEFAULT_ELEVEN_MODEL, help="ElevenLabs model ID.")
    parser.add_argument("--stability", type=float, default=0.32)
    parser.add_argument("--similarity", type=float, default=0.78)
    parser.add_argument("--style", type=float, default=0.62)
    parser.add_argument("--speed", type=float, default=1.02, help="ElevenLabs speaking speed (0.7-1.2).")
    parser.add_argument("--rate", default="+5%", help="Edge TTS speaking rate (e.g. +5%%, +10%%).")
    parser.add_argument("--pitch", default="+0Hz", help="Edge TTS pitch adjustment.")
    parser.add_argument("--normalize", action="store_true", help="Normalize to -14 LUFS via ffmpeg.")
    parser.add_argument("--quota", action="store_true", help="Print ElevenLabs character quota.")
    parser.add_argument("--list-voices", action="store_true", help="List available voices.")
    args = parser.parse_args()

    if args.quota:
        print_quota()
        return 0
    if args.list_voices:
        list_voices(args.provider)
        return 0

    if not args.out:
        parser.error("--out is required when generating audio.")

    out_mp3 = args.out.resolve()
    words_json = out_mp3.with_name("words.json")
    srt_file = out_mp3.with_name("captions.srt")
    beats_timing_file = out_mp3.with_name("beats_timing.json")

    if args.beats_json:
        if args.provider != "elevenlabs":
            parser.error("--beats-json currently requires --provider elevenlabs.")
        voice = args.voice or os.environ.get("ELEVENLABS_VOICE_ID") or DEFAULT_ELEVEN_VOICE
        words, beat_timings = generate_expressive_beats(
            beats_json_path=args.beats_json.resolve(),
            out_mp3=out_mp3,
            voice_arg=voice,
            model_id=args.model,
            default_stability=args.stability,
            default_similarity=args.similarity,
            default_style=args.style,
            default_speed=args.speed,
        )
        beats_timing_file.write_text(json.dumps(beat_timings, indent=2), encoding="utf-8")
        print(f"Beats: {beats_timing_file}")
    else:
        if args.script:
            text = args.script.read_text(encoding="utf-8").strip()
        elif args.text:
            text = args.text.strip()
        else:
            parser.error("Provide --text, --script, or --beats-json.")

        if args.provider == "elevenlabs":
            voice = args.voice or os.environ.get("ELEVENLABS_VOICE_ID") or DEFAULT_ELEVEN_VOICE
            words = generate_elevenlabs(
                text=text,
                out_mp3=out_mp3,
                voice_arg=voice,
                model_id=args.model,
                stability=args.stability,
                similarity=args.similarity,
                style=args.style,
                speed=args.speed,
            )
        else:
            voice = args.voice or DEFAULT_EDGE_VOICE
            words = asyncio.run(
                _generate_edge_async(text=text, out_mp3=out_mp3, voice=voice, rate=args.rate, pitch=args.pitch)
            )

    if args.normalize:
        raw_tmp = out_mp3.with_name(f"{out_mp3.stem}_raw{out_mp3.suffix}")
        out_mp3.replace(raw_tmp)
        normalize_audio(raw_tmp, out_mp3)
        raw_tmp.unlink(missing_ok=True)

    write_captions(words, words_json, srt_file)
    print(f"Audio: {out_mp3}")
    print(f"Words: {words_json} ({len(words)} words)")
    print(f"SRT:   {srt_file}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
