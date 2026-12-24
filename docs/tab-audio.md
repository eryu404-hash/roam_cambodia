# Optional tab audio analysis

[Support index](Implementation-Support.md) · [Local prerequisites](2026-12-19-local-video.md)

Full TikTok URLs can open a player without providing speech to the host. ImportForm mounts web/app/TabAudio.tsx under the preview. Use desktop Chrome or Edge at http://127.0.0.1:3000 with media dependencies installed. Select Record tab audio, choose only a tab with authorized content and enable tab audio. Play the desired section. No microphone is requested. Windows, monitors and selections missing audio are rejected. Browser permission and tab audio availability depend on browser and OS.

MediaRecorder buffers the selected audio track in memory. Discard before stopping to skip analysis. Stopping sharing, Stop and analyze or the 60-second timer sends WebM or MP4 audio to the local POST /api/analyze route. Closing the panel cancels capture but cannot retract already submitted data. The x-roam-source tab branch in media/analyze.py decodes mono audio with FFmpeg and calls Whisper without frame OCR. Results are private and temporary. Review names before opening the filtered map. No automatic download or shared transcript is created.

If no speech appears, check playback, selection and audio-sharing permission. Use authorized local files when tab capture is unavailable. Roll back by removing the TabAudio mount in ImportForm and the tab branch in the route and worker together. No database changes.

Production build, 11 unit tests, link-map integration and media smoke checks passed. Synthetic WebM speech submitted to the endpoint returned Angkor Wat and Bayon with other transcription errors. Browser permission dialog, live recording and Khmer performance remain unverified.
