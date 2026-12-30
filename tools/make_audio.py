"""Renders every word, sentence and letter with a free Georgian voice into MP3 sprites, unit by unit, so a lesson needs one or two files.
Usage: make_audio.py MODEL_DIR OUT"""
import json, subprocess, sys, os, tempfile, numpy as np, soundfile as sf
from multiprocessing import Pool
model, out = sys.argv[1], sys.argv[2]
SR, GAP, LIMIT = 22050, int(22050 * .22), 75
tts = None
def load():
    global tts
    import sherpa_onnx
    tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
        vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=model + '/ka_GE-natia-medium.onnx', tokens=model + '/tokens.txt', data_dir=model + '/espeak-ng-data'), num_threads=1)))
def say(text):
    a = tts.generate(text if text[-1] in '?!' else text + '.', sid=0, speed=.86); assert a.sample_rate == SR
    x = np.array(a.samples, dtype=np.float32); loud = np.where(np.abs(x) > .012)[0]
    if len(loud): x = x[max(0, loud[0] - 900): loud[-1] + 2200]
    x = x / max(.05, np.abs(x).max()) * .82
    n = 400; x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    return x
def encode(job):
    n, parts = job; buf = np.concatenate([np.r_[x, np.zeros(GAP, np.float32)] for _, x in parts])
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        sf.write(t.name, buf, SR); subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', t.name, '-ac', '1', '-b:a', '48k', f'{out}/ka-{n}.mp3'])
if __name__ == '__main__':
    c = json.loads(subprocess.check_output(['node', os.path.dirname(os.path.abspath(__file__)) + '/dump_content.js']))
    groups = [[('letter:' + l, l if l in 'აეიოუ' else l + 'ა') for l in c['letters']]] + [[(t, t) for t in u['words'] + u['sentences']] for u in c['units']]
    flat = [i for g in groups for i in g]
    with Pool(4, load) as p:
        clips = dict(zip([k for k, _ in flat], p.imap(say, [t for _, t in flat], 4)))
        index, sprites, cur, pos = {}, [], [], 0
        def flush():
            global cur, pos
            if cur: sprites.append(cur)
            cur, pos = [], 0
        for g in groups:
            size = sum(len(clips[k]) + GAP for k, _ in g) / SR
            if pos / SR + size > LIMIT + 15: flush()
            for k, _ in g:
                if k in index: continue
                x = clips[k]; index[k] = [len(sprites), round(pos / SR, 3), round(len(x) / SR, 3)]; cur.append((k, x)); pos += len(x) + GAP
                if pos / SR > LIMIT + 25: flush()
        flush(); p.map(encode, enumerate(sprites), 1)
    json.dump(index, open(out + '/ka.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(len(index), 'clips', len(sprites), 'sprites')
