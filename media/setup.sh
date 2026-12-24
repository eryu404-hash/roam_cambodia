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
