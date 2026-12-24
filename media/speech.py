from pathlib import Path
import sys
import wave
import numpy as np
from pywhispercpp.model import Model

directory = Path(__file__).resolve().parent / "models"
model = next(p for p in directory.glob("ggml-tiny*.bin") if p.stat().st_size > 30000000)
with wave.open(sys.argv[1]) as stream:
    data = np.frombuffer(stream.readframes(stream.getnframes()),dtype="<i2").astype("float32") / 32768
if len(data) and np.max(np.abs(data)) > 0.005:
    engine = Model(str(model), context_params={"use_gpu":False}, n_threads=4, language="auto", initial_prompt="Siem Reap, Angkor Wat, Bayon, Ta Prohm, Kampong Phluk, Phnom Kulen, Tonlé Sap.", print_progress=False, print_realtime=False)
    print(" ".join(segment.text for segment in engine.transcribe(data)))
