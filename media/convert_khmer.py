"""Build a local whisper.cpp FP16 file using the multilingual Small layout."""
from pathlib import Path
import hashlib
import json
import math
import struct
import numpy as np

root = Path(__file__).resolve().parent / 'models'
base = root / 'ggml-small-q5_1.bin'
weights = root / 'khmer.safetensors.part'
target = root / 'ggml-khmer-small.bin'

def check(path, digest):
    with path.open('rb') as stream:
        if hashlib.file_digest(stream, 'sha256').hexdigest() != digest:
            raise ValueError('Incorrect model checksum: ' + path.name)

def mapped(name):
    for old,new in [
        ('embed_positions.weight','positional_embedding'),('embed_tokens','token_embedding'),
        ('encoder.layer_norm','encoder.ln_post'),('decoder.layer_norm','decoder.ln'),
        ('.layers.','.blocks.'),('self_attn_layer_norm','attn_ln'),
        ('encoder_attn_layer_norm','cross_attn_ln'),('final_layer_norm','mlp_ln'),
        ('encoder_attn','cross_attn'),('self_attn','attn'),
        ('q_proj','query'),('k_proj','key'),('v_proj','value'),('out_proj','out'),
        ('.fc1.','.mlp.0.'),('.fc2.','.mlp.2.')]:
        name=name.replace(old,new)
    return name

check(base,'ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb')
check(weights,'6430fa68304112c2e18cb628b39d297328c634b178c339bfd4df1680dff655c0')
with base.open('rb') as layout, weights.open('rb') as source, target.with_suffix('.part').open('wb') as out:
    size,=struct.unpack('<Q',source.read(8))
    tensors={mapped(k):v for k,v in json.loads(source.read(size)).items() if k!='__metadata__'}
    # Retain the checked model's mel filters and multilingual vocabulary.
    header=bytearray(layout.read(572465))
    struct.pack_into('<i',header,44,1)
    out.write(header)
    while raw:=layout.read(12):
        rank,length,kind=struct.unpack('<iii',raw)
        dimensions=layout.read(4*rank)
        shape=struct.unpack('<'+'i'*rank,dimensions)
        name=layout.read(length)
        layout.seek(math.prod(shape)*{0:4,1:2,7:24}[kind]//(32 if kind==7 else 1),1)
        meta=tensors.pop(name.decode())
        if meta['dtype']!='F32' or math.prod(meta['shape'])!=math.prod(shape):
            raise ValueError(name)
        start,end=meta['data_offsets']
        source.seek(8+size+start)
        data=np.frombuffer(source.read(end-start),dtype='<f4')
        out.write(struct.pack('<iii',rank,length,int(kind!=0))+dimensions+name)
        data.astype('<f2' if kind else '<f4',copy=False).tofile(out)
    if tensors:
        raise ValueError(list(tensors))
target.with_suffix('.part').replace(target)
