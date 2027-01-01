#!/bin/sh
set -eu
cd "$(dirname "$0")"
python3.11 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm ci
mkdir -p models
model=models/ggml-tiny-q5_1.bin
if [ ! -f "$model" ];then
  curl --retry 3 -fL https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny-q5_1.bin -o "$model.part"
  echo "818710568da3ca15689e31a743197b520007872ff9576237bda97bd1b469c3d7  $model.part" | shasum -a 256 -c -
  mv "$model.part" "$model"
fi
model=models/ggml-small-q5_1.bin
if [ ! -f "$model" ];then
  curl --retry 3 -fL https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small-q5_1.bin -o "$model.part"
  echo "ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb  $model.part" | shasum -a 256 -c -
  mv "$model.part" "$model"
fi
if [ ! -f models/ggml-khmer-small.bin ]; then
  curl --retry 3 -fL https://huggingface.co/seanghay/whisper-small-khmer-v2/resolve/main/model.safetensors -o models/khmer.safetensors.part
  .venv/bin/python convert_khmer.py
  rm models/khmer.safetensors.part
fi
