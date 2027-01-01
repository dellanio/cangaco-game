"""Gera duas páginas autocontidas a partir dos recursos versionados. Python 3.9+."""
from pathlib import Path
import base64
import json
import re

HERE = Path(__file__).resolve().parent
DEST = Path.cwd() / "atlas-offline"


def encoded(path):
    return base64.b64encode((HERE / path).read_bytes()).decode("ascii")


def build(page):
    source = page.read_text(encoding="utf-8")
    head, source = source.split('<p id="loading">', 1)
    for name, mime in [('fontes/pt-sans-400.woff2','font/woff2'),('fontes/pt-serif-700.woff2','font/woff2'),('ui/menu/capa.jpg','image/jpeg')]:
        path = '../../public/sertao-novo/' + name
        head = head.replace(path, 'data:' + mime + ';base64,' + encoded(path))
    paths, sheets = re.search(r'const paths=(.+), sheets=(.+);', source).groups()
    files = {k: encoded(v) for k, v in json.loads(paths).items()}
    album = {}
    for path in json.loads(sheets):
        album.update(json.loads((HERE / path).read_text(encoding="utf-8")))
    files.update({k: v.split(',')[1] for k, v in album.items() if k.endswith('.jpg')})
    body = source.split('</script>', 1)[1]
    body = body.replace('function initAtlas(){', '')
    body = body.replace('for(let i of data)if(album[i.file])i.thumb=album[i.file];', '')
    body = body.replace('setup()}\n</script></html>', 'setup()\n</script></html>')
    if album:
        pre, entries = body.split('<script>const data=', 1)
        rows, end = json.JSONDecoder().raw_decode(entries)
        for row in rows:
            if row['file'].endswith('.glb'):
                row['thumb'] = album[row['file']]
        body = pre + '<script>const data=' + json.dumps(rows, ensure_ascii=False) + entries[end:]
    contents = head + '<script>const files=' + json.dumps(files) + ';window.buf=k=>Uint8Array.from(atob(files[k]),x=>x.charCodeAt(0)).buffer;</script>' + body
    DEST.mkdir(exist_ok=True)
    target = DEST / page.name
    target.write_bytes(contents.encode('utf-8'))
    print(target)


if __name__ == '__main__':
    for page in sorted(HERE.glob('Pianco-*.html')):
        build(page)
