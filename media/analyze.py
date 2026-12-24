import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
folder = Path(sys.argv[1])
source = str(folder / "clip")
options = ["-v", "error", "-protocol_whitelist", "file",
           "-format_whitelist", "mov,matroska,webm"]
warnings = []


def run(args, timeout=20):
    return subprocess.run(args, capture_output=True, check=True, timeout=timeout).stdout.decode()


def extract():
    info = json.loads(run(["ffprobe", *options, "-show_entries",
        "format=duration:stream=codec_type,width,height", "-of", "json", source]))
    video = next(s for s in info["streams"] if s["codec_type"] == "video")
    duration = float(info["format"]["duration"])
    if not 0 < duration <= 60 or video["width"] * video["height"] > 2073600:
        raise ValueError()
    base = ["ffmpeg", "-nostdin", *options, "-threads", "2", "-i", source, "-t", "60"]
    run([*base, "-an", "-vf", "fps=6/%f:round=up,scale=960:960:force_original_aspect_ratio=decrease" % max(1,duration),
         "-frames:v", "6", str(folder / "%02d.png")], 30)
    if not any(folder.glob("*.png")):
        raise ValueError()
    if any(s["codec_type"] == "audio" for s in info["streams"]):
        try:
            run([*base, "-vn", "-ac", "1", "-ar", "16000", str(folder / "voice.wav")])
        except subprocess.SubprocessError:
            warnings.append("Could not decode audio.")


def transcript():
    audio = folder / "voice.wav"
    if not audio.exists():
        return ""
    try:
        output = run([sys.executable, str(ROOT / "speech.py"), str(audio)], 60)
        return output.strip()
    except subprocess.SubprocessError:
        warnings.append("Speech recognition unavailable. Review the screen text or add a caption.")
        return ""


if sys.argv[2:]==["tab"]:
    try:
        run(["ffmpeg", "-nostdin", *options, "-i", source, "-t", "60",
             "-vn", "-ac", "1", "-ar", "16000", str(folder / "voice.wav")])
    except (OSError, subprocess.SubprocessError):
        print(json.dumps({"error":"No readable tab audio. Check Share tab audio and retry."}))
        sys.exit()
    speech = transcript()
    print(json.dumps({"speech":speech[:3000], "warnings":warnings}))
    sys.exit()

try:
    extract()
except (ValueError, KeyError, StopIteration, subprocess.SubprocessError, OSError):
    print(json.dumps({"error":"Use an MP4, MOV or WebM clip up to 60 seconds and 1080p. Check FFmpeg is installed."}))
    sys.exit()

try:
    screen = run(["node", str(ROOT / "ocr.cjs"), str(folder)], 45)
except (OSError, subprocess.SubprocessError):
    screen = ""
    warnings.append("Screen text recognition failed.")
lines = list(dict.fromkeys(s.strip() for s in screen.splitlines() if s.strip()))
speech = transcript()
print(json.dumps({"screen":"\n".join(lines)[:4000], "speech":speech[:3000], "warnings":warnings}))
