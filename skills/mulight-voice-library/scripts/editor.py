"""给兼容的沐光剪辑台单文件副本加入离线试听台，不覆盖输入文件。"""
import argparse, base64, json, re
from pathlib import Path

ASSETS = Path(__file__).resolve().parents[1] / 'assets'


def build(src, dest, originals=None):
    html = Path(src).read_text('utf-8')
    pattern = r"atob\('([A-Za-z0-9+/=]{200,})'\)"
    matches = list(re.finditer(pattern, html))
    marker = "function voiceRoom(seed=''){"
    matches = [m for m in matches if marker.encode() in base64.b64decode(m[1])]
    if len(matches) != 1:
        raise ValueError('不兼容的剪辑台，需要内置原版配音库的 studio.html。')
    match = matches[0]
    page = base64.b64decode(match[1]).decode()
    if page.count(marker) != 1 or 'voiceRoomStock' in page or 'const ML_VOICES' in page:
        raise ValueError('请使用未安装扩展的剪辑台原文件，不要重复集成。')
    def read(name):
        return (ASSETS / name).read_text('utf-8')
    catalog = read('catalog.js')
    records = json.loads(catalog.partition('=')[2].strip().rstrip(';'))
    samples = {}
    for v in records:
        if not v['seconds']:
            continue
        code = v['id']
        if not re.fullmatch(r'[A-Za-z-]+',code):
            raise ValueError('异常角色代号')
        data = (ASSETS / 'samples' / (code+'.mp3')).read_bytes()
        samples[code] = 'data:audio/mpeg;base64,' + base64.b64encode(data).decode()
    code = '\n'.join([catalog, read('library.js'),
        'const mlLibraryCSS='+json.dumps(read('library.css'))+';',
        'const mlAudio='+json.dumps(samples)+';',
        'const mlLocal='+json.dumps(originals or {})+';',
        read('editor.js')])
    if '</script' in code.lower():
        raise ValueError('扩展内容含不安全的脚本结束标记')
    page = page.replace(marker,code+"\nfunction voiceRoomStock(seed=''){")
    page = page.replace('<button id="voices">配音库</button>','<button id="voices">我的配音</button>')
    out = html[:match.start(1)] + base64.b64encode(page.encode()).decode() + html[match.end(1):]
    trigger = "if(location.hash==='#voices')"
    if out.count(trigger)!=1:
        raise ValueError('未找到兼容的启动入口')
    out = out.replace(trigger,"if(location.hash==='#voices'||!location.hash)")
    out = re.sub('<title>[^<]*</title>','<title>沐光剪辑台 · 我的配音</title>',out,count=1)
    with Path(dest).open('x',encoding='utf8',newline='') as f:
        f.write(out)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('studio', type=Path)
    p.add_argument('output', type=Path)
    args=p.parse_args()
    build(args.studio,args.output)
    print('已生成',args.output.name)
