# Local video analysis

[Support index](Implementation-Support.md) · [Caption import](2026-12-19-import.md)

## Scope and operation

In Import expand Analyze a local video. Choose a clip you are allowed to process and select Analyze video. The preview stays in the browser until analysis sends a copy to the local server. Review editable text and rerun Find destinations after correcting names. URLs alone remain caption-assisted. There is no social media downloader.

## Setup

Use Python 3.11, Node, npm, ffmpeg and ffprobe on PATH. From a fresh checkout run `./media/setup.sh` before starting the website. The script installs pinned Python packages, Tesseract.js with English and Khmer data and a checksum-verified multilingual Whisper tiny quantized model. The Python 3.9 environment failed to import pywhispercpp due to unsupported type syntax. Use 3.11. This Mac uses a .venv link to .py311. For offline use retain the installed environment and model.

## Implementation and limitations

web/app/ImportForm.tsx sends the clip as the POST body to web/app/api/analyze/route.ts. This local-only endpoint checks origin, custom header and size, accepts one request per process and removes its temporary directory on completion. media/analyze.py checks the stream with ffprobe, extracts up to six PNGs and mono 16 kHz audio with FFmpeg. ocr.cjs reads the frames. speech.py runs Whisper on CPU. The browser combines output with the existing caption and matches names in the sample catalog. No results are published. The quick model trades accuracy for speed. Text may be wrong or missed. Test real Khmer audio and text before relying on it.

Use MP4, MOV or WebM, maximum 15 MiB, 60 seconds and 2,073,600 pixels. This development endpoint runs subprocesses on the host. Keep it local and use trusted media. A public service needs isolated workers and resource controls. Closing the dialog does not cancel processing.

## Troubleshooting and rollback

For 403 use the loopback address and same port. For 422 check format, duration and FFmpeg. For 429 wait for the current clip. For 503 verify media/.venv/bin/python and start Next from web. For missing speech check the audio track, model checksum and Python version. OCR can run without speech. If analysis fails, use manual captions. To roll back remove the local analysis section and route together. Browser saves need no migration.

## Verification

Run `node media/smoke.mjs` with the site running on port 3000. Origin rejection, malformed input rejection and English title recognition passed. A generated voiced MP4 returned screen text “Angkor Wat” but the speech model misheard Angkor Wat and Bayon as Vancouver and Bayard. Automatic recognition is experimental. The production build passed.
