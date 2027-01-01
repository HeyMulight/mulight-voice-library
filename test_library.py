"""Run python test_library.py at the repository root."""
import json, os, struct, sys, tempfile, wave
from pathlib import Path
root=Path(__file__).resolve().parent
sk=root/'skills/mulight-voice-library'
sys.path.insert(0,str(sk/'scripts'))
import voice

roles=voice.ROLES
assert len(roles)==len({r["id"] for r in roles})==40
assert len({r['lang'] for r in roles})==18
assert voice.select("原版")["id"]=="O" and voice.select("C")["id"]=="C"
names=set()
for r in roles:
    if not r["seconds"]:
        assert r["id"]=="ja-f"
        continue
    clip=voice.ASSETS/'samples'/(r["id"]+'.mp3')
    assert clip.exists() and clip.stat().st_size>10000 and len(r["wave"])==86
    names.add(clip.read_bytes())
assert len(names)==39
with tempfile.TemporaryDirectory() as tmp:
    tmp=Path(tmp)
    wav=tmp/'test.wav'
    with wave.open(str(wav),'wb') as w:
        w.setparams((1,2,24000,0,'NONE',''))
        w.writeframes(bytes(24000*2*3))
    srt=tmp/'a.srt'
    srt.write_text('1\n00:00:00,100 --> 00:00:01,100\na\n\n2\n00:00:01,500 --> 00:00:02,900\nb\n',encoding='utf8')
    out=tmp/'test.mulight'
    voice.project(wav,out,srt,'test')
    raw=out.read_bytes()
    assert raw[:8]==b'MLTRACK1'
    n=struct.unpack('<I',raw[8:12])[0]+12
    clips=json.loads(raw[12:n])['doc']['clips']
    assert len(clips)==2 and all(c['l']==1 for c in clips) and clips[1]['at']==1.3
    assert raw[n:]==wav.read_bytes()
    try:voice.project(wav,out,srt,'test')
    except FileExistsError:pass
    else:raise AssertionError('overwrote an existing project')
    srt.write_text('00:00:00,500 --> 00:00:04,000',encoding='utf8')
    try:voice.project(wav,tmp/'error.mulight',srt,'test')
    except ValueError:pass
    else:raise AssertionError('timestamp out of bounds')
print('OK')
