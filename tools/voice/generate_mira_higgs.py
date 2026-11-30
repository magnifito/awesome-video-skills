"""
Local Higgs Audio V3 (bosonai/higgs-audio-v3-tts-4b via mlx-audio) voice generator for Mira,
the fictional presenter in the Magnifito showcase videos, in English and Bulgarian.

Conditions Higgs Audio V3 on Mira's existing AI-designed female voice
(showcase/07-broll/voice/mira.wav, Qwen3-TTS VoiceDesign, Apache-2.0 — synthetic, not a real
person) so she keeps a consistent female vocal identity across both English and Bulgarian,
with $0 API cost and 100% offline execution on Apple Silicon.

Commands:
  lines                   print every showcase line (EN + BG)
  speak [line ...]        synthesise each line (default: all of LINES) locally with Higgs Audio V3
                          and cache the 24 kHz mono WAV + metadata outside the repo
  check                   run faster-whisper over every sample and print word errors, length,
                          speaking rate, peak and clipping
  compare                 write compare.wav (every sample, loudness-matched to -16 LUFS, with
                          silences between them) and README.txt next to the samples

Usage (runs cleanly via uv without touching the repo's venvs):

    uv run --python 3.12 --with mlx-audio --with torch python tools/voice/generate_mira_higgs.py speak
    uv run --python 3.12 --with mlx-audio --with torch python tools/voice/generate_mira_higgs.py compare

    # Whisper check (uses the existing mgvideo transcribe venv if installed):
    ~/.cache/mgvideo/venvs/transcribe/bin/python -I tools/voice/generate_mira_higgs.py check

Environment overrides:
  MAGNIFITO_HIGGS_HOME    output cache directory (default ~/.cache/magnifito-higgs)
  MAGNIFITO_HIGGS_MODEL   Hugging Face model id (default bosonai/higgs-audio-v3-tts-4b)
  MAGNIFITO_HIGGS_REF     path to custom reference WAV (default: Mira's synthetic 07-broll voice)
  MAGNIFITO_HIGGS_REFTEXT exact transcript of MAGNIFITO_HIGGS_REF
  MAGNIFITO_HIGGS_SEED    integer seed (default 42)
"""

from __future__ import annotations

import difflib
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import wave
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parents[2]
HOME = Path(os.environ.get("MAGNIFITO_HIGGS_HOME", Path.home() / ".cache" / "magnifito-higgs"))
SAMPLES = HOME / "samples"

MODEL_ID = os.environ.get("MAGNIFITO_HIGGS_MODEL", "bosonai/higgs-audio-v3-tts-4b")
DEFAULT_REF_WAV = REPO / "showcase" / "07-broll" / "voice" / "mira.wav"
# Skip the opening "At Magnifito..." sentence (0.38..2.56 s) so the reference clip doesn't bias
# Higgs Audio V3 toward the wrong stress on Magnifito.
DEFAULT_REF_SPAN = (2.96, 14.05)
DEFAULT_REF_TEXT = (
    "Websites, social media, email and ads, all in one plan. "
    "Then we automate the follow-up. "
    "Every new lead gets a welcome email, and your sales team hears about it."
)

# Phonetic/stress respellings applied only to the text sent to TTS (display text, captions, and
# Whisper checks still use the real spelling in LINES).
PRONUNCIATION_MAP: dict[str, dict[str, str]] = {
    "en": {
        "Magnifito": "MagNIffito",  # stress on NI (like "magnificent")
        "Sofia": "Sohfia",          # Bulgarian stress on SO
    },
    "bg": {
        "Магнифито": "МагНИфито",   # stress on НИ
    },
}

SAMPLE_RATE = 24000
SEED_OVERRIDE = os.environ.get("MAGNIFITO_HIGGS_SEED", "").strip()
DEFAULT_SEEDS: dict[str, int] = {
    "en-03-main": 42,
    "en-07-main": 42,
    "en-s-main": 42,
    "bg-03-main": 43,
    "bg-07-main": 43,
    "bg-s-main": 42,
}
STT_MODEL = "large-v3-turbo"
COMPARE_LUFS = -16.0
COMPARE_GAP_S = 1.2

# The showcase lines in both languages (matching tools/voice/generate_mira.py).
LINES: dict[str, tuple[str, str]] = {
    "en-03-main": (
        "en",
        "Hi, I'm Mira from Magnifito. So, we're a digital marketing agency in Sofia. "
        "We build websites, run social media, email and ads, and we automate the boring parts, "
        "so your team can focus on growth. Let's talk about your next campaign.",
    ),
    "en-07-main": (
        "en",
        "At Magnifito, we run your whole funnel. Websites, social media, email and ads, all in one plan. "
        "Then we automate the follow-up. Every new lead gets a welcome email, and your sales team hears about it.",
    ),
    "en-s-main": ("en", "We plan every post a month ahead, so the brand sounds like one voice."),
    "bg-03-main": (
        "bg",
        "Здравейте, аз съм Мира от Магнифито. Ние сме агенция за дигитален маркетинг в София. "
        "Правим уебсайтове, водим социалните мрежи, имейлите и рекламите, и автоматизираме скучните части, "
        "за да може екипът ви да се съсредоточи върху растежа. Хайде да поговорим за следващата ви кампания.",
    ),
    "bg-07-main": (
        "bg",
        "В Магнифито поемаме цялата ви фуния. Уебсайтове, социални мрежи, имейли и реклами, в един общ план. "
        "После автоматизираме последващите стъпки. Всеки нов контакт получава имейл за добре дошли, "
        "а търговският ви екип научава за него веднага.",
    ),
    "bg-s-main": ("bg", "Планираме всяка публикация месец напред, за да звучи марката с един глас."),
}


# --- reference preparation & synthesis --------------------------------------------------------


def prepare_reference() -> tuple[Path, str]:
    custom_ref = os.environ.get("MAGNIFITO_HIGGS_REF", "").strip()
    if custom_ref:
        ref_path = Path(custom_ref).expanduser().resolve()
        if not ref_path.exists():
            raise SystemExit(f"Reference audio not found: {ref_path}")
        ref_text = os.environ.get("MAGNIFITO_HIGGS_REFTEXT", "").strip()
        return ref_path, ref_text

    if not DEFAULT_REF_WAV.exists():
        raise SystemExit(f"Default Mira reference not found: {DEFAULT_REF_WAV}")

    SAMPLES.mkdir(parents=True, exist_ok=True)
    trimmed = HOME / "mira_ref_clean.wav"
    if not trimmed.exists():
        t0, t1 = DEFAULT_REF_SPAN
        subprocess.run(
            [
                "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                "-i", str(DEFAULT_REF_WAV),
                "-ss", f"{t0:.3f}", "-to", f"{t1:.3f}",
                "-ac", "1", "-ar", str(SAMPLE_RATE), "-c:a", "pcm_s16le",
                str(trimmed),
            ],
            check=True,
        )
    return trimmed, DEFAULT_REF_TEXT


def apply_pronunciation(lang: str, text: str) -> str:
    spoken = text
    for src, dst in PRONUNCIATION_MAP.get(lang, {}).items():
        spoken = spoken.replace(src, dst)
    return spoken


def sample_key(ref_path: Path, ref_text: str, spoken_text: str, seed: int) -> str:
    ref_digest = hashlib.sha256(ref_path.read_bytes()).hexdigest()[:12]
    blob = json.dumps([MODEL_ID, ref_digest, ref_text, spoken_text, seed], sort_keys=True)
    return hashlib.sha256(blob.encode()).hexdigest()[:10]


def speak(line_ids: list[str], seed: int | None = None) -> list[Path]:
    ref_path, ref_text = prepare_reference()
    SAMPLES.mkdir(parents=True, exist_ok=True)

    todo: list[tuple[str, str, str, str, int, Path]] = []
    outputs: list[Path] = []
    for lid in line_ids:
        if lid not in LINES:
            raise SystemExit(f"Unknown line {lid!r}; choose from: {', '.join(LINES)}")
        lang, text = LINES[lid]
        line_seed = seed if seed is not None else (int(SEED_OVERRIDE) if SEED_OVERRIDE else DEFAULT_SEEDS.get(lid, 42))
        spoken = apply_pronunciation(lang, text)
        out = SAMPLES / f"{lid}-{sample_key(ref_path, ref_text, spoken, line_seed)}.wav"
        outputs.append(out)
        if out.exists():
            print(f"{lid}: cached {out.name}")
        else:
            todo.append((lid, lang, text, spoken, line_seed, out))

    if not todo:
        return outputs

    from mlx_audio.audio_io import write as audio_write
    from mlx_audio.tts import load as tts_load

    t0 = time.time()
    print(f"Loading {MODEL_ID}...", flush=True)
    model = tts_load(MODEL_ID)
    print(f"Loaded in {time.time() - t0:.1f}s (ref: {ref_path.name})", flush=True)

    for lid, lang, text, spoken, line_seed, out in todo:
        t1 = time.time()
        print(f"{lid}: synthesising {len(spoken)} chars ({lang}, seed={line_seed})...", flush=True)
        kwargs = {
            "text": spoken,
            "ref_audio": str(ref_path),
            "seed": line_seed,
        }
        if ref_text:
            kwargs["ref_text"] = ref_text
        result = next(model.generate(**kwargs))
        audio_write(str(out), result.audio, result.sample_rate)
        dur = len(result.audio) / result.sample_rate
        elapsed = time.time() - t1
        print(f"  -> {out.name} ({dur:.1f}s audio in {elapsed:.1f}s, sr={result.sample_rate})", flush=True)
        meta = {
            "line": lid,
            "language": lang,
            "text": text,
            "spoken_text": spoken,
            "model_id": MODEL_ID,
            "ref_audio": str(ref_path),
            "ref_text": ref_text,
            "seed": line_seed,
            "sample_rate": int(result.sample_rate),
            "duration_s": round(float(dur), 3),
        }
        out.with_suffix(".json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")

    return outputs


# --- checks & comparison reel -----------------------------------------------------------------


def read_wav(p: Path) -> np.ndarray:
    r = subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-loglevel", "error",
            "-i", str(p), "-ac", "1", "-ar", str(SAMPLE_RATE), "-f", "f32le", "-",
        ],
        capture_output=True,
        check=True,
    )
    return np.frombuffer(r.stdout, dtype="<f4").copy()


def norm_words(s: str) -> list[str]:
    return [w for w in re.sub(r"[^\w\s']", " ", s.lower()).split() if w]


def latest_samples() -> list[tuple[str, Path]]:
    out = []
    for lid in LINES:
        files = [
            f for ext in ("wav", "mp3") for f in SAMPLES.glob(f"{lid}*.{ext}")
            if f.stem == lid or f.stem.startswith(lid + "-")
        ]
        files.sort(key=lambda p: p.stat().st_mtime)
        if files:
            out.append((lid, files[-1]))
    return out


def check() -> None:
    from faster_whisper import WhisperModel

    samples = latest_samples()
    if not samples:
        raise SystemExit("No samples yet; run speak first")

    model = WhisperModel(STT_MODEL, device="cpu", compute_type="int8")
    for lid, p in samples:
        lang, text = LINES[lid]
        a = read_wav(p)
        # faster-whisper expects 16 kHz float32 numpy array (avoids PyAV version issues)
        r16 = subprocess.run(
            ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(p), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
            capture_output=True,
            check=True,
        )
        a16 = np.frombuffer(r16.stdout, dtype="<f4").copy()
        segs, _ = model.transcribe(a16, language=lang, beam_size=5, word_timestamps=True)
        heard = " ".join(s.text for s in segs)
        ref, hyp = norm_words(text), norm_words(heard)
        sm = difflib.SequenceMatcher(a=ref, b=hyp, autojunk=False)
        errors = sum(max(i2 - i1, j2 - j1) for op, i1, i2, j1, j2 in sm.get_opcodes() if op != "equal")
        dur = len(a) / SAMPLE_RATE
        peak = 20 * np.log10(max(float(np.abs(a).max()), 1e-9))
        clipped = int((np.abs(a) >= 0.999).sum())
        print(
            f"{lid}: {dur:.1f} s, {len(ref) / max(dur, 0.1) * 60:.0f} words/min, "
            f"word errors {errors}/{len(ref)}, peak {peak:.1f} dBFS, clipped {clipped}"
        )
        if errors:
            print(f"    heard: {heard.strip()}")


def lufs(a: np.ndarray) -> float:
    r = subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-nostats", "-f", "f32le",
            "-ar", str(SAMPLE_RATE), "-ac", "1", "-i", "-",
            "-af", "ebur128", "-f", "null", "-",
        ],
        input=a.astype("<f4").tobytes(),
        capture_output=True,
    )
    stderr = r.stderr.decode(errors="replace")
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", stderr)
    return float(m[-1])


def compare() -> Path:
    parts, order = [], []
    gap = np.zeros(int(COMPARE_GAP_S * SAMPLE_RATE), dtype=np.float32)
    for lid, p in latest_samples():
        a = read_wav(p)
        a = a * 10 ** ((COMPARE_LUFS - lufs(a)) / 20)
        parts += [np.clip(a, -0.98, 0.98), gap]
        order.append(f"{len(order) + 1}. {lid} ({p.name}): {LINES[lid][1]}")
    if not parts:
        raise SystemExit("No samples yet; run speak first")
    pcm = (np.concatenate(parts) * 32767).astype("<i2").tobytes()
    out = SAMPLES / "compare.wav"
    with wave.open(str(out), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SAMPLE_RATE)
        w.writeframes(pcm)
    (SAMPLES / "README.txt").write_text(
        f"Higgs Audio V3 ({MODEL_ID}) conditioned on Mira's synthetic female voice; "
        f"loudness matched to {COMPARE_LUFS} LUFS.\n\n"
        + "\n".join(order)
        + "\n"
    )
    print(out)
    return out


def main(argv: list[str]) -> None:
    cmd = argv[0] if argv else ""
    if cmd == "lines":
        for lid, (lang, text) in LINES.items():
            print(f"{lid}  ({lang})\n{text}\n")
    elif cmd == "speak":
        speak(argv[1:] or list(LINES))
    elif cmd == "check":
        check()
    elif cmd == "compare":
        compare()
    else:
        print(__doc__)
        raise SystemExit(2)


if __name__ == "__main__":
    main(sys.argv[1:])
