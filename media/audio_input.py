"""Validate the FFmpeg output and prepare quiet local Khmer recordings."""
import wave
import numpy as np


def read_voice(path, language):
    with wave.open(path, "rb") as stream:
        count = stream.getnframes()
        if (stream.getnchannels(), stream.getsampwidth(), stream.getframerate()) != (1, 2, 16000) or count > 60 * 16000:
            raise ValueError("Expected up to 60 seconds of 16 kHz mono PCM")
        samples = stream.readframes(count)
        if len(samples) != 2 * count:
            raise ValueError("Incomplete audio")
    data = np.frombuffer(samples, dtype="<i2").astype("float32") / 32768
    if language == "km" and len(data):
        data -= np.mean(data)
        peak = np.max(np.abs(data))
        if 0.005 < peak < 0.5:
            data *= min(4, 0.5 / peak)
        np.clip(data, -1, 1, out=data)
    return data
