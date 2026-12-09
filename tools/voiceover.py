"""Generate AI voiceovers + Remotion word-level captions via ElevenLabs, Edge TTS, or Gemini TTS."""

from __future__ import annotations

import argparse
import asyncio
import base64
import os
import sys
from pathlib import Path

from dotenv import load_dotenv

from audio_utils import (
    chars_to_remotion_words,
    normalize_audio,
    workspace_root,
    write_captions,
)

DEFAULT_ELEVEN_VOICE = "Liam"
DEFAULT_ELEVEN_MODEL = "eleven_multilingual_v2"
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
) -> list[dict]:
    from elevenlabs.client import ElevenLabs
    from elevenlabs.types import VoiceSettings

    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("ELEVENLABS_API_KEY is missing in .env or environment.")

    client = ElevenLabs(api_key=api_key)
    voice_id = resolve_eleven_voice_id(client, voice_arg)

    resp = client.text_to_speech.convert_with_timestamps(
        voice_id=voice_id,
        text=text,
        model_id=model_id,
        output_format="mp3_44100_128",
        voice_settings=VoiceSettings(
            stability=stability,
            similarity_boost=similarity,
            style=style,
            speed=speed,
            use_speaker_boost=True,
        ),
    )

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
    parser.add_argument("--out", type=Path, help="Output audio path (e.g. videos/demo/audio/voice.mp3).")
    parser.add_argument("--voice", help="Voice name/ID (provider-specific).")
    parser.add_argument("--model", default=DEFAULT_ELEVEN_MODEL, help="ElevenLabs model ID.")
    parser.add_argument("--stability", type=float, default=0.45)
    parser.add_argument("--similarity", type=float, default=0.75)
    parser.add_argument("--style", type=float, default=0.15)
    parser.add_argument("--speed", type=float, default=1.05, help="ElevenLabs speaking speed (0.7-1.2).")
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

    if args.script:
        text = args.script.read_text(encoding="utf-8").strip()
    elif args.text:
        text = args.text.strip()
    else:
        parser.error("Provide --text or --script.")

    out_mp3 = args.out.resolve()
    words_json = out_mp3.with_name("words.json")
    srt_file = out_mp3.with_name("captions.srt")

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
