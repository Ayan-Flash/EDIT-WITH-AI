"""Search, download, normalize, verify, and attribute Openverse audio SFX.

Uses the Openverse Audio API (https://github.com/WordPress/openverse,
endpoint https://api.openverse.org/v1/audio/) without requiring an API key,
and prepares broadcast-ready 48 kHz WAV assets in `sfx/` or per-video audio folders.
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

sys.path.insert(0, str(Path(__file__).resolve().parent))
from audio_utils import ensure_ffmpeg_on_path, workspace_root  # noqa: E402

OPENVERSE_API = "https://api.openverse.org/v1/audio/"
USER_AGENT = "EDIT-WITH-AI/1.0 (https://github.com/Ayan-Flash/EDIT-WITH-AI)"
MAX_DOWNLOAD_BYTES = 32 * 1024 * 1024
ALLOWED_COMMERCIAL_LICENSES = {"cc0", "pdm", "by", "by-sa"}
NEGATIVE_TITLE_WORDS = {
    "loop",
    "bgm",
    "music",
    "song",
    "podcast",
    "ambience",
    "ambient",
    "soundscape",
    "rain",
    "symphony",
    "mixtape",
    "10 minutes",
    "hour",
}


@dataclass(frozen=True)
class PresetSlot:
    name: str
    queries: tuple[str, ...]
    max_search_sec: float
    cap_sec: float
    min_search_sec: float = 0.05


DEFAULT_SLOTS: tuple[PresetSlot, ...] = (
    PresetSlot("click", ("ui click", "mouse click", "button click"), max_search_sec=2.5, cap_sec=0.45),
    PresetSlot("whoosh", ("whoosh", "swoosh transition"), max_search_sec=3.5, cap_sec=1.0),
    PresetSlot("pop", ("bubble pop", "ui pop", "pop"), max_search_sec=2.5, cap_sec=0.55),
    PresetSlot("ding", ("notification ding", "bell ding"), max_search_sec=4.0, cap_sec=1.6),
    PresetSlot("typing", ("keyboard typing", "mechanical keyboard clicks"), max_search_sec=10.0, cap_sec=2.0),
    PresetSlot("error", ("error beep", "wrong buzzer"), max_search_sec=3.5, cap_sec=1.1),
    PresetSlot("hit", ("punch hit impact", "impact hit"), max_search_sec=3.5, cap_sec=0.9),
    PresetSlot("boom", ("sub boom impact", "cinematic boom"), max_search_sec=5.0, cap_sec=2.0),
    PresetSlot("scratch", ("record scratch", "vinyl scratch"), max_search_sec=2.5, cap_sec=0.9),
)


def find_ffprobe() -> str:
    ffmpeg_path = Path(ensure_ffmpeg_on_path())
    candidate = ffmpeg_path.with_name("ffprobe.exe" if os.name == "nt" else "ffprobe")
    if candidate.exists():
        return str(candidate)
    found = shutil.which("ffprobe")
    if found:
        return found
    raise FileNotFoundError(f"ffprobe not found alongside {ffmpeg_path}")


def http_get_json(url: str, retries: int = 5) -> dict[str, Any]:
    last_err: Exception | None = None
    for attempt in range(retries):
        try:
            req = Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
            with urlopen(req, timeout=25) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except HTTPError as exc:
            last_err = exc
            if exc.code == 429 and attempt + 1 < retries:
                retry_hdr = exc.headers.get("Retry-After") if exc.headers else None
                try:
                    wait_sec = min(75.0, max(5.0, float(retry_hdr) + 1.0)) if retry_hdr else min(60.0, 8.0 * (attempt + 1))
                except ValueError:
                    wait_sec = min(60.0, 8.0 * (attempt + 1))
                print(f"[rate-limit] Openverse HTTP 429; waiting {wait_sec:.0f}s before retry {attempt + 1}/{retries - 1}...", flush=True)
                time.sleep(wait_sec)
                continue
            if exc.code in (500, 502, 503, 504) and attempt + 1 < retries:
                time.sleep(1.5 * (attempt + 1))
                continue
            raise
        except URLError as exc:
            last_err = exc
            if attempt + 1 < retries:
                time.sleep(1.5 * (attempt + 1))
                continue
            raise
    assert last_err is not None
    raise last_err


def download_audio_bytes(url: str, retries: int = 2) -> tuple[bytes, str]:
    last_err: Exception | None = None
    for attempt in range(retries):
        try:
            req = Request(url, headers={"User-Agent": USER_AGENT})
            with urlopen(req, timeout=30) as resp:
                ctype = (resp.headers.get_content_type() or "").lower()
                if "html" in ctype or "json" in ctype or "xml" in ctype:
                    raise ValueError(f"Unexpected content type {ctype!r} from {url}")
                data = resp.read(MAX_DOWNLOAD_BYTES + 1)
                if not data:
                    raise ValueError(f"Empty response from {url}")
                if len(data) > MAX_DOWNLOAD_BYTES:
                    raise ValueError(f"Download exceeds {MAX_DOWNLOAD_BYTES} bytes limit")
                return data, ctype
        except (HTTPError, URLError, ValueError) as exc:
            last_err = exc
            if attempt + 1 < retries:
                time.sleep(0.8 * (attempt + 1))
                continue
            raise
    assert last_err is not None
    raise last_err


def score_candidate(item: dict[str, Any], query: str, min_ms: int, max_ms: int, prefer_cc0: bool) -> float | None:
    lic = (item.get("license") or "").lower()
    if lic not in ALLOWED_COMMERCIAL_LICENSES:
        return None
    if item.get("mature"):
        return None
    url = item.get("url") or ""
    if not url.startswith(("http://", "https://")):
        return None

    dur_ms = item.get("duration")
    if isinstance(dur_ms, (int, float)):
        if dur_ms < min_ms:
            return None
        # Allow oversized recordings at lower priority only when nothing shorter matches
        duration_score = 40.0 if dur_ms <= max_ms else -15.0 - min(30.0, (dur_ms - max_ms) / 2000.0)
        # Prefer crisp 0.15s..1.8s hits inside valid window
        ideal_ms = min(1200.0, max_ms * 0.5)
        duration_score -= min(18.0, abs(dur_ms - ideal_ms) / 250.0)
    else:
        duration_score = 0.0

    title = (item.get("title") or "").lower()
    tags = " ".join((t.get("name") or "").lower() for t in (item.get("tags") or []) if isinstance(t, dict))
    hay = f"{title} {tags}"

    q_words = [w for w in re.split(r"\s+", query.lower()) if w]
    match_bonus = sum(12.0 for w in q_words if w in title) + sum(4.0 for w in q_words if w in tags)
    neg_penalty = sum(25.0 for bad in NEGATIVE_TITLE_WORDS if bad in hay and bad not in q_words)
    lic_bonus = 22.0 if lic in ("cc0", "pdm") and prefer_cc0 else (10.0 if lic in ("cc0", "pdm") else 0.0)
    filetype_bonus = 4.0 if (item.get("filetype") or "").lower() in ("wav", "flac", "mp3", "ogg") else 0.0

    return lic_bonus + match_bonus + duration_score + filetype_bonus - neg_penalty


def search_openverse(
    query: str,
    licenses: str = "cc0,by",
    min_duration: float = 0.05,
    max_duration: float = 3.5,
    limit: int = 8,
    prefer_cc0: bool = True,
) -> list[dict[str, Any]]:
    lic_list = [x.strip().lower() for x in licenses.split(",") if x.strip()]
    for lic in lic_list:
        if lic not in ALLOWED_COMMERCIAL_LICENSES:
            raise ValueError(f"Unsupported non-commercial or unknown license {lic!r}; use cc0,by")

    params = {
        "q": query,
        "license": ",".join(lic_list),
        "mature": "false",
        "page_size": 20,
    }
    url = f"{OPENVERSE_API}?{urlencode(params)}"
    payload = http_get_json(url)
    results = payload.get("results") or []

    min_ms = int(min_duration * 1000)
    max_ms = int(max_duration * 1000)
    scored: list[tuple[float, dict[str, Any]]] = []
    for item in results:
        score = score_candidate(item, query=query, min_ms=min_ms, max_ms=max_ms, prefer_cc0=prefer_cc0)
        if score is not None:
            scored.append((score, item))

    scored.sort(key=lambda pair: pair[0], reverse=True)
    ranked: list[dict[str, Any]] = []
    for score, item in scored[:limit]:
        copy_item = dict(item)
        copy_item["_rank_score"] = round(score, 2)
        ranked.append(copy_item)
    return ranked


def probe_audio(path: Path) -> dict[str, Any]:
    ffprobe = find_ffprobe()
    proc = subprocess.run(
        [
            ffprobe,
            "-v",
            "error",
            "-show_entries",
            "format=duration,size,format_name:stream=codec_name,sample_rate,channels",
            "-of",
            "json",
            str(path),
        ],
        check=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    info = json.loads(proc.stdout)
    streams = info.get("streams") or []
    fmt = info.get("format") or {}
    if not streams:
        raise ValueError(f"No audio stream found in {path}")
    s0 = streams[0]
    dur = float(fmt.get("duration") or 0.0)
    if dur <= 0.02:
        raise ValueError(f"Audio duration too short ({dur}s) in {path}")
    return {
        "format": fmt.get("format_name"),
        "codec": s0.get("codec_name"),
        "sample_rate": int(s0.get("sample_rate") or 0),
        "channels": int(s0.get("channels") or 0),
        "duration_sec": round(dur, 4),
        "bytes": int(fmt.get("size") or path.stat().st_size),
    }


def detect_volume(path: Path) -> tuple[float, float]:
    ffmpeg = ensure_ffmpeg_on_path()
    proc = subprocess.run(
        [ffmpeg, "-hide_banner", "-i", str(path), "-af", "volumedetect", "-f", "null", "NUL" if os.name == "nt" else "/dev/null"],
        check=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    max_match = re.search(r"max_volume:\s*(-?[\d.]+)\s*dB", proc.stderr)
    mean_match = re.search(r"mean_volume:\s*(-?[\d.]+)\s*dB", proc.stderr)
    max_db = float(max_match.group(1)) if max_match else 0.0
    mean_db = float(mean_match.group(1)) if mean_match else -24.0
    return max_db, mean_db


def process_sfx_to_wav(raw_path: Path, out_wav: Path, cap_sec: float | None, target_lufs: float = -18.0, trim_silence: bool = True) -> dict[str, Any]:
    ffmpeg = ensure_ffmpeg_on_path()
    probe_audio(raw_path)

    with tempfile.TemporaryDirectory(prefix="openverse_sfx_") as tmp:
        tmp_dir = Path(tmp)
        trimmed = tmp_dir / "trimmed.wav"

        filters: list[str] = []
        if trim_silence:
            filters.append("silenceremove=start_periods=1:start_threshold=-42dB")
        if cap_sec is not None and cap_sec > 0.05:
            filters.append(f"atrim=0:{cap_sec:.3f}")
        filters.append("afade=t=in:d=0.005")

        cmd_stage1 = [
            ffmpeg,
            "-y",
            "-i",
            str(raw_path),
            "-vn",
            "-af",
            ",".join(filters),
            "-ar",
            "48000",
            "-ac",
            "2",
            "-c:a",
            "pcm_s16le",
            str(trimmed),
        ]
        subprocess.run(cmd_stage1, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

        stage1_info = probe_audio(trimmed)
        dur = stage1_info["duration_sec"]
        # Guard against silence-trimmed empty clip fallback
        if dur < 0.06 and trim_silence:
            cmd_fallback = [
                ffmpeg,
                "-y",
                "-i",
                str(raw_path),
                "-vn",
                "-af",
                f"atrim=0:{(cap_sec or 1.5):.3f},afade=t=in:d=0.005",
                "-ar",
                "48000",
                "-ac",
                "2",
                "-c:a",
                "pcm_s16le",
                str(trimmed),
            ]
            subprocess.run(cmd_fallback, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            stage1_info = probe_audio(trimmed)
            dur = stage1_info["duration_sec"]

        fade_len = min(0.03, dur * 0.2)
        fade_start = max(0.0, dur - fade_len)
        max_db, _mean_db = detect_volume(trimmed)

        norm_filters: list[str] = []
        if dur < 0.8:
            # Peak-normalize ultra-short hits to -3 dBFS so loudnorm gating doesn't alter transients
            gain = max(-18.0, min(18.0, -3.0 - max_db))
            norm_filters.append(f"volume={gain:.2f}dB")
            norm_filters.append(f"afade=t=out:st={fade_start:.3f}:d={fade_len:.3f}")
        else:
            norm_filters.append(f"afade=t=out:st={fade_start:.3f}:d={fade_len:.3f}")
            norm_filters.append(f"loudnorm=I={target_lufs:.1f}:TP=-2.0:LRA=11")

        out_wav.parent.mkdir(parents=True, exist_ok=True)
        cmd_stage2 = [
            ffmpeg,
            "-y",
            "-i",
            str(trimmed),
            "-af",
            ",".join(norm_filters),
            "-ar",
            "48000",
            "-ac",
            "2",
            "-c:a",
            "pcm_s16le",
            str(out_wav),
        ]
        subprocess.run(cmd_stage2, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    final_info = probe_audio(out_wav)
    final_max_db, final_mean_db = detect_volume(out_wav)
    final_info["max_volume_db"] = final_max_db
    final_info["mean_volume_db"] = final_mean_db
    final_info["sha256"] = sha256_file(out_wav)
    return final_info


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def safe_slug(text: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "-", text.strip().lower()).strip("-")
    return slug or "sfx"


def load_manifest(out_dir: Path) -> dict[str, Any]:
    path = out_dir / "manifest.json"
    if path.exists():
        data = json.loads(path.read_text(encoding="utf-8"))
        if isinstance(data, dict) and isinstance(data.get("clips"), dict):
            return data
    return {
        "source": "Openverse Audio API (https://api.openverse.org/v1/audio/, powered by WordPress/openverse)",
        "updated_at": None,
        "clips": {},
    }


def save_manifest_and_attribution(out_dir: Path, manifest: dict[str, Any]) -> None:
    manifest["updated_at"] = datetime.now(timezone.utc).isoformat()
    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    lines = [
        "# SFX Attribution & License Log",
        "",
        "Generated by `tools/openverse_sfx.py` via the Openverse Audio API (`https://github.com/WordPress/openverse`).",
        "Audio binaries (`*.wav`) remain gitignored; re-hydrate them on any machine via `python tools/openverse_sfx.py sync`.",
        "",
        "| Slot | File | Title | Creator | License | Source | Duration (s) |",
        "|---|---|---|---|---|---|---|",
    ]
    for name in sorted(manifest["clips"].keys()):
        entry = manifest["clips"][name]
        lic = f"{entry.get('license', '').upper()} {entry.get('license_version', '')}".strip()
        landing = entry.get("foreign_landing_url") or entry.get("detail_url") or ""
        title = (entry.get("title") or "").replace("|", "\\|")
        creator = (entry.get("creator") or "Unknown").replace("|", "\\|")
        title_cell = f"[{title}]({landing})" if landing else title
        dur = entry.get("analysis", {}).get("duration_sec", "")
        src = entry.get("provider") or entry.get("source") or "openverse"
        lines.append(f"| `{name}` | `{entry.get('file')}` | {title_cell} | {creator} | [{lic}]({entry.get('license_url', '')}) | {src} | {dur} |")

    lines.extend(["", "## Full Attribution Statements", ""])
    for name in sorted(manifest["clips"].keys()):
        entry = manifest["clips"][name]
        attr = entry.get("attribution") or f'"{entry.get("title")}" by {entry.get("creator")} ({entry.get("license")})'
        lines.append(f"- **`{name}`**: {attr}")

    (out_dir / "ATTRIBUTION.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def fetch_item_to_slot(
    item: dict[str, Any],
    slot_name: str,
    out_dir: Path,
    cap_sec: float | None,
    query_used: str | None = None,
    target_lufs: float = -18.0,
) -> dict[str, Any]:
    url = item.get("url")
    if not url:
        raise ValueError(f"Openverse item {item.get('id')} has no downloadable audio url")

    lic = (item.get("license") or "").lower()
    if lic not in ALLOWED_COMMERCIAL_LICENSES:
        raise ValueError(f"License {lic!r} is outside commercial-safe set {sorted(ALLOWED_COMMERCIAL_LICENSES)}")

    ext = (item.get("filetype") or "mp3").lower()
    data, _ctype = download_audio_bytes(url)
    out_dir.mkdir(parents=True, exist_ok=True)
    out_wav = out_dir / f"{safe_slug(slot_name)}.wav"

    with tempfile.TemporaryDirectory(prefix="ov_raw_") as tmp:
        raw_file = Path(tmp) / f"raw.{ext}"
        raw_file.write_bytes(data)
        analysis = process_sfx_to_wav(raw_file, out_wav, cap_sec=cap_sec, target_lufs=target_lufs)

    entry = {
        "slot": safe_slug(slot_name),
        "file": out_wav.name,
        "id": item.get("id"),
        "title": item.get("title"),
        "creator": item.get("creator"),
        "creator_url": item.get("creator_url"),
        "license": item.get("license"),
        "license_version": item.get("license_version"),
        "license_url": item.get("license_url"),
        "attribution": item.get("attribution"),
        "provider": item.get("provider"),
        "source": item.get("source"),
        "foreign_landing_url": item.get("foreign_landing_url"),
        "detail_url": item.get("detail_url") or f"{OPENVERSE_API}{item.get('id')}/",
        "download_url": url,
        "query": query_used,
        "cap_sec": cap_sec,
        "target_lufs": target_lufs,
        "original_duration_ms": item.get("duration"),
        "analysis": analysis,
    }
    return entry


def grab_best(
    queries: list[str],
    slot_name: str,
    out_dir: Path,
    licenses: str = "cc0,by",
    max_search_sec: float = 4.0,
    cap_sec: float | None = 1.5,
    target_lufs: float = -18.0,
) -> dict[str, Any]:
    errors: list[str] = []
    for idx, query in enumerate(queries):
        if idx > 0:
            time.sleep(1.5)
        try:
            candidates = search_openverse(
                query=query,
                licenses=licenses,
                max_duration=max_search_sec,
                limit=8,
            )
        except HTTPError as exc:
            errors.append(f"query={query!r}: {exc}")
            if exc.code == 429:
                break
            continue
        except Exception as exc:
            errors.append(f"query={query!r}: {exc}")
            continue

        if not candidates:
            errors.append(f"query={query!r}: no matching candidates")
            continue

        for cand in candidates[:5]:
            try:
                return fetch_item_to_slot(
                    cand,
                    slot_name=slot_name,
                    out_dir=out_dir,
                    cap_sec=cap_sec,
                    query_used=query,
                    target_lufs=target_lufs,
                )
            except Exception as exc:
                errors.append(f"id={cand.get('id')}: {exc}")
                continue

    raise RuntimeError(f"Failed to fetch SFX slot {slot_name!r}: " + "; ".join(errors[-5:]))


def cmd_search(args: argparse.Namespace) -> int:
    results = search_openverse(
        query=args.query,
        licenses=args.license,
        min_duration=args.min_duration,
        max_duration=args.max_duration,
        limit=args.limit,
    )
    if args.json:
        print(json.dumps(results, indent=2, ensure_ascii=False))
        return 0
    if not results:
        print(f"No Openverse audio results matched {args.query!r}")
        return 1
    for r in results:
        dur = f"{(r.get('duration') or 0)/1000:.2f}s"
        print(
            f"{r.get('id')}  score={r.get('_rank_score'):5.1f}  "
            f"lic={str(r.get('license')).upper():5s}  dur={dur:6s}  "
            f"{r.get('title')}  [{r.get('url')}]"
        )
    return 0


def cmd_fetch(args: argparse.Namespace) -> int:
    out_dir = Path(args.out_dir).resolve()
    item = http_get_json(f"{OPENVERSE_API}{args.id}/")
    slot = args.name or safe_slug(item.get("title") or args.id)
    entry = fetch_item_to_slot(item, slot_name=slot, out_dir=out_dir, cap_sec=args.cap_sec, target_lufs=args.lufs)
    manifest = load_manifest(out_dir)
    manifest["clips"][entry["slot"]] = entry
    save_manifest_and_attribution(out_dir, manifest)
    print(f"Fetched {entry['slot']} -> {out_dir / entry['file']} ({entry['analysis']['duration_sec']}s, {entry['license'].upper()})")
    return 0


def cmd_grab(args: argparse.Namespace) -> int:
    out_dir = Path(args.out_dir).resolve()
    queries = [args.query] + (args.fallback_query or [])
    slot = args.name or safe_slug(args.query)
    entry = grab_best(
        queries=queries,
        slot_name=slot,
        out_dir=out_dir,
        licenses=args.license,
        max_search_sec=args.max_duration,
        cap_sec=args.cap_sec,
        target_lufs=args.lufs,
    )
    manifest = load_manifest(out_dir)
    manifest["clips"][entry["slot"]] = entry
    save_manifest_and_attribution(out_dir, manifest)
    print(f"Grabbed {entry['slot']} -> {out_dir / entry['file']} ({entry['analysis']['duration_sec']}s, {entry['license'].upper()}, '{entry['title']}')")
    return 0


def cmd_bootstrap(args: argparse.Namespace) -> int:
    out_dir = Path(args.out_dir).resolve()
    manifest = load_manifest(out_dir)
    failures: list[str] = []
    for preset in DEFAULT_SLOTS:
        target = out_dir / f"{preset.name}.wav"
        if target.exists() and not args.force and preset.name in manifest["clips"]:
            print(f"[skip] {preset.name}.wav already exists")
            continue
        try:
            entry = grab_best(
                queries=list(preset.queries),
                slot_name=preset.name,
                out_dir=out_dir,
                licenses=args.license,
                max_search_sec=preset.max_search_sec,
                cap_sec=preset.cap_sec,
            )
            manifest["clips"][entry["slot"]] = entry
            save_manifest_and_attribution(out_dir, manifest)
            print(f"[ok]   {preset.name}.wav <- '{entry['title']}' ({entry['license'].upper()}, {entry['analysis']['duration_sec']}s)", flush=True)
            time.sleep(1.5)
        except Exception as exc:
            failures.append(f"{preset.name}: {exc}")
            print(f"[fail] {preset.name}: {exc}", file=sys.stderr)
    return 1 if failures else 0


def cmd_sync(args: argparse.Namespace) -> int:
    out_dir = Path(args.out_dir).resolve()
    manifest_path = Path(args.manifest).resolve() if args.manifest else (out_dir / "manifest.json")
    if not manifest_path.exists():
        print(f"Manifest not found at {manifest_path}; running bootstrap for default SFX slots.")
        return cmd_bootstrap(argparse.Namespace(out_dir=str(out_dir), force=args.force, license="cc0,by"))

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    clips = manifest.get("clips") or {}
    if not clips:
        return cmd_bootstrap(argparse.Namespace(out_dir=str(out_dir), force=args.force, license="cc0,by"))

    failures: list[str] = []
    for slot, old in sorted(clips.items()):
        target = out_dir / (old.get("file") or f"{slot}.wav")
        if target.exists() and not args.force:
            try:
                probe_audio(target)
                print(f"[ok]   {target.name} present & valid")
                continue
            except Exception:
                pass
        try:
            item = http_get_json(f"{OPENVERSE_API}{old['id']}/")
            entry = fetch_item_to_slot(
                item,
                slot_name=slot,
                out_dir=out_dir,
                cap_sec=old.get("cap_sec"),
                query_used=old.get("query"),
                target_lufs=float(old.get("target_lufs") or -18.0),
            )
        except Exception:
            q = [old.get("query") or slot]
            try:
                entry = grab_best(q, slot_name=slot, out_dir=out_dir, cap_sec=old.get("cap_sec"))
            except Exception as exc2:
                failures.append(f"{slot}: {exc2}")
                print(f"[fail] {slot}: {exc2}", file=sys.stderr)
                continue
        manifest["clips"][slot] = entry
        save_manifest_and_attribution(out_dir, manifest)
        print(f"[sync] {entry['file']} ({entry['analysis']['duration_sec']}s)")
    return 1 if failures else 0


def cmd_verify(args: argparse.Namespace) -> int:
    out_dir = Path(args.out_dir).resolve()
    manifest = load_manifest(out_dir)
    clips = manifest.get("clips") or {}
    if not clips:
        print(f"No clips recorded in {out_dir / 'manifest.json'}", file=sys.stderr)
        return 1
    failures = 0
    for slot, entry in sorted(clips.items()):
        wav_path = out_dir / (entry.get("file") or f"{slot}.wav")
        if not wav_path.exists():
            print(f"[missing] {wav_path}", file=sys.stderr)
            failures += 1
            continue
        info = probe_audio(wav_path)
        print(f"[valid] {wav_path.name:12s}  {info['duration_sec']:6.3f}s  {info['sample_rate']}Hz  ch={info['channels']}  {info['bytes']}B")
    return 1 if failures else 0


def build_parser() -> argparse.ArgumentParser:
    default_sfx_dir = str(workspace_root() / "sfx")
    parser = argparse.ArgumentParser(
        description="Search, download, normalize, and verify open-licensed SFX from Openverse."
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_search = sub.add_parser("search", help="Search Openverse audio API without downloading")
    p_search.add_argument("query", help="Search keywords, e.g. 'ui click' or 'whoosh'")
    p_search.add_argument("--license", default="cc0,by", help="Comma-separated Openverse licenses (default: cc0,by)")
    p_search.add_argument("--min-duration", type=float, default=0.05, help="Minimum duration in seconds")
    p_search.add_argument("--max-duration", type=float, default=3.5, help="Preferred max duration in seconds")
    p_search.add_argument("--limit", type=int, default=8, help="Max results to display")
    p_search.add_argument("--json", action="store_true", help="Print JSON output")
    p_search.set_defaults(func=cmd_search)

    p_fetch = sub.add_parser("fetch", help="Download and normalize a specific Openverse item by UUID")
    p_fetch.add_argument("--id", required=True, help="Openverse audio UUID")
    p_fetch.add_argument("--name", help="Output filename stem (e.g. click, whoosh)")
    p_fetch.add_argument("--out-dir", default=default_sfx_dir, help=f"Output folder (default: {default_sfx_dir})")
    p_fetch.add_argument("--cap-sec", type=float, default=2.0, help="Trim clip duration ceiling in seconds")
    p_fetch.add_argument("--lufs", type=float, default=-18.0, help="Target LUFS for >=0.8s clips")
    p_fetch.set_defaults(func=cmd_fetch)

    p_grab = sub.add_parser("grab", help="Search and fetch the best candidate for a named slot")
    p_grab.add_argument("--query", required=True, help="Primary search query")
    p_grab.add_argument("--fallback-query", action="append", help="Optional fallback query (repeatable)")
    p_grab.add_argument("--name", help="Output filename stem (defaults to slug of query)")
    p_grab.add_argument("--license", default="cc0,by", help="Allowed licenses (default: cc0,by)")
    p_grab.add_argument("--max-duration", type=float, default=4.0, help="Preferred max source duration")
    p_grab.add_argument("--cap-sec", type=float, default=1.5, help="Trim clip duration ceiling")
    p_grab.add_argument("--lufs", type=float, default=-18.0, help="Target LUFS for >=0.8s clips")
    p_grab.add_argument("--out-dir", default=default_sfx_dir, help=f"Output folder (default: {default_sfx_dir})")
    p_grab.set_defaults(func=cmd_grab)

    p_boot = sub.add_parser("bootstrap", help="Fetch the 9 default workspace SFX slots into sfx/")
    p_boot.add_argument("--out-dir", default=default_sfx_dir, help=f"Output folder (default: {default_sfx_dir})")
    p_boot.add_argument("--license", default="cc0,by", help="Allowed licenses (default: cc0,by)")
    p_boot.add_argument("--force", action="store_true", help="Re-download existing files")
    p_boot.set_defaults(func=cmd_bootstrap)

    p_sync = sub.add_parser("sync", help="Re-hydrate audio files listed in sfx/manifest.json")
    p_sync.add_argument("--manifest", help="Path to manifest.json (defaults to <out-dir>/manifest.json)")
    p_sync.add_argument("--out-dir", default=default_sfx_dir, help=f"Output folder (default: {default_sfx_dir})")
    p_sync.add_argument("--force", action="store_true", help="Re-download even if valid files exist")
    p_sync.set_defaults(func=cmd_sync)

    p_verify = sub.add_parser("verify", help="Verify all SFX listed in manifest.json with ffprobe")
    p_verify.add_argument("--out-dir", default=default_sfx_dir, help=f"Output folder (default: {default_sfx_dir})")
    p_verify.set_defaults(func=cmd_verify)

    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()
    return int(args.func(args))


if __name__ == "__main__":
    raise SystemExit(main())
