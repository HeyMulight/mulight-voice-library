"""沐光配音库。查询选角、管理本机声线、从 WAV 制作独立 A1 工程。"""
import argparse, json, os, re, secrets, shutil, struct, sys, tempfile, wave
from pathlib import Path

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
ROLES = json.loads((ASSETS / 'catalog.js').read_text('utf8').partition('=')[2].strip().rstrip(';'))
KEYS = dict(C='ml-year-c',O='ml-year-original',A='ml-year-a',B='ml-year-b')
VALID = r'[A-Za-z0-9_.:-]{6,180}'

def select(value):
    exact = [r for r in ROLES if value.lower() in (r['id'].lower(),r['title'],KEYS.get(r['id'],'-'))]
    if value in ('原版','原配音'):return select('O')
    if len(exact)!=1:raise ValueError('未知角色，请用 list 查询。')
    return exact[0]

def registry():
    user = Path(os.getenv('LOCALAPPDATA') or Path.home()/'.local/share')
    return Path(os.getenv('MULIGHT_VOICE_DIR') or user/'HeyMulight/private')/'voices.json'

def read():
    f=registry()
    try:
        data=json.loads(f.read_text('utf-8-sig'))
    except FileNotFoundError:
        return {}
    if not isinstance(data,dict) or not all(isinstance(x,str) and isinstance(y,str) for x,y in data.items()):
        raise ValueError('本机绑定表格式不正确，未修改')
    return data

def bind(key):
    val=sys.stdin.readline().strip()
    if not re.fullmatch(VALID,val):raise ValueError('请从标准输入提供有效声线编号。')
    f=registry()
    if f.resolve().is_relative_to(ASSETS.parent):raise ValueError('请把私人绑定保存在 Skill 外部。')
    f.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
    data=read()
    if key in data and data[key]!=val:raise ValueError('已有不同绑定，已保留原值。')
    data[key]=val
    with tempfile.NamedTemporaryFile('w',dir=f.parent,delete=False,encoding='utf-8') as tmp:
        json.dump(data,tmp,ensure_ascii=False,indent=2)
    os.replace(tmp.name,f)
    print('已绑定',key)

def project(wav,dest,srt,title):
    if dest.suffix.lower()!='.mulight':raise ValueError('工程后缀应为 .mulight')
    with wave.open(str(wav),'rb') as w:
        if w.getnchannels() not in (1,2) or w.getsampwidth()!=2 or w.getcomptype()!='NONE':
            raise ValueError('需要单声道或双声道 PCM 16 位 WAV')
        duration=w.getnframes()/w.getframerate()
    if duration<=0:raise ValueError('WAV 没有声音数据')
    spans=[]
    if srt:
        stamp=r'(\d{1,2}):([0-5]\d):([0-5]\d)[,.](\d{3})'
        for line in srt.read_text('utf-8-sig').splitlines():
            if '-->' not in line:continue
            m=re.fullmatch(r'\s*'+stamp+r'\s*-->\s*'+stamp+r'\s*',line)
            if not m:raise ValueError('SRT 时间码无效')
            parts=list(map(int,m.groups()))
            a,b=[parts[i]*3600+parts[i+1]*60+parts[i+2]+parts[i+3]/1000 for i in (0,4)]
            if a>=b or (spans and a<spans[-1][1]) or b>duration+.001:
                raise ValueError('字幕重叠、倒置或超出配音时长')
            spans.append((a,b))
        if not spans:raise ValueError('SRT 缺少时间码')
    cuts=[0]+[(a[1]+b[0])/2 for a,b in zip(spans,spans[1:])]+[duration]
    uid=lambda: secrets.token_hex(10)
    src=uid()
    rows=[dict(id=src,type='audio/wav',name=title[:60]+'.wav',size=wav.stat().st_size)]
    clips=[dict(id=uid(),file=src,l=1,at=a,d=b-a,off=a,db=0,fi=0,fo=0) for a,b in zip(cuts,cuts[1:])]
    doc=dict(pid=uid(),quality=1080,words=[],notes=[],title=title[:80],ratio='auto',clips=clips,
             tracks=[dict(lock=False,mute=False,solo=False) for _ in range(4)])
    header=json.dumps(dict(format='MULIGHT-TIMELINE-1',doc=doc,rows=rows,pos=0,zoom=1),
                      ensure_ascii=False,separators=(',',':')).encode()
    dest.parent.mkdir(parents=True,exist_ok=True)
    with dest.open('xb') as f,wav.open('rb') as source:
        f.write(b'MLTRACK1'+struct.pack('<I',len(header))+header)
        shutil.copyfileobj(source,f)
    if dest.stat().st_size!=12+len(header)+rows[0]['size']:raise ValueError('工程不完整')
    print(dest.name,'A1',len(clips),'段',round(duration,3),'秒')

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    cmds=ap.add_subparsers(dest='mode',required=True)
    cmds.add_parser('list').add_argument('query',nargs='?',default='')
    for cmd in ('show','lookup','bind'):cmds.add_parser(cmd).add_argument('id')
    cmds.add_parser('page')
    p=cmds.add_parser('project')
    p.add_argument('wav',type=Path);p.add_argument('dest',type=Path)
    p.add_argument('--srt',type=Path);p.add_argument('--title',default='沐光旁白')
    a=ap.parse_args()
    if a.mode=='project':return project(a.wav,a.dest,a.srt,a.title)
    if a.mode=='page':return print(ASSETS/'index.html')
    if a.mode=='list':
        for r in ROLES:
            display='  '.join(r[k] for k in ('id','language','gender','title'))
            if a.query.lower() in display.lower():print(display,'试听' if r['seconds'] else '暂无样音')
        return
    r=select(a.id)
    key=KEYS.get(r['id'],r['id'])
    if a.mode=='bind':return bind(key)
    if a.mode=='lookup':
        val=read().get(key,'')
        if not re.fullmatch(VALID,val):raise ValueError('本机未绑定此角色')
        print(val)
    else:
        print(json.dumps({k:v for k,v in r.items() if k!='wave'},ensure_ascii=False))
        if r['seconds']: print(ASSETS/'samples'/(r['id']+'.mp3'))

if __name__=='__main__':
    try:main()
    except FileExistsError:sys.exit('输出文件已存在，请换一个新文件名。')
    except PermissionError:sys.exit('读写权限不足，请仅申请所需文件的权限。')
    except (ValueError,FileNotFoundError,wave.Error) as e:sys.exit(str(e))
