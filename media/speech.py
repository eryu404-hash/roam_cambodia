from pathlib import Path
import sys
import os
import wave
import numpy as np
from pywhispercpp.model import Model

directory = Path(__file__).resolve().parent / "models"
model = directory / "ggml-small-q5_1.bin"
if not model.is_file() or model.stat().st_size != 190085487:
    model = directory / "ggml-tiny-q5_1.bin"
language = "km" if os.getenv("ROAM_LANGUAGE") == "km" else "auto"
if language == 'km':
    model = directory / 'ggml-khmer-small.bin'
    if not model.is_file():
        raise FileNotFoundError('Run media/setup.sh to install the Khmer model')
with wave.open(sys.argv[1]) as stream:
    data = np.frombuffer(stream.readframes(stream.getnframes()),dtype="<i2").astype("float32") / 32768
if len(data) and np.max(np.abs(data)) > 0.005:
    engine = Model(str(model), context_params={"use_gpu":False}, n_threads=4, language=language, translate=False, print_progress=False, print_realtime=False)
    print(" ".join(segment.text for segment in engine.transcribe(data)))
