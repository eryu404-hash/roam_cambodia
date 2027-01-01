import io
import wave
import unittest
import numpy as np
from audio_input import read_voice


def sample(values, rate=16000):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as stream:
        stream.setparams((1, 2, rate, 0, "NONE", ""))
        stream.writeframes(np.array(values, dtype="<i2").tobytes())
    buf.seek(0)
    return buf


class VoiceTest(unittest.TestCase):
    def test_quiet_khmer_and_silence(self):
        quiet = [-500, 500] * 8000
        np.testing.assert_allclose(read_voice(sample(quiet), "km"), 4 * read_voice(sample(quiet), "auto"))
        self.assertFalse(read_voice(sample([1200] * 16000), "km").any())
        self.assertLess(np.max(read_voice(sample([-50, 50]), "km")), 0.005)

    def test_limits(self):
        for audio in [sample([0], 8000), sample(np.zeros(960001))]:
            with self.assertRaises(ValueError):
                read_voice(audio, "km")
