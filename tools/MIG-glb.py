"""Inspecao somente leitura dos GLBs autorizados pelo D-057; sem dependencias externas."""
import hashlib
import json
import struct
from pathlib import Path

ROOT = Path.cwd() / 'public' / 'meshy'
SOURCES = [e['file'] for e in json.loads((ROOT / 'MANIFEST.json').read_text())['entries']]


def dimensions(b):
    if b.startswith(b'\x89PNG\r\n\x1a\n'):
        return dict(zip(('width', 'height'), struct.unpack('>II', b[16:24])))
    if b.startswith(b'\xff\xd8'):
        i = 2
        while i < len(b):
            if b[i] != 255:
                i += 1
                continue
            while i < len(b) and b[i] == 255:
                i += 1
            if i >= len(b):
                break
            marker = b[i]
            i += 1
            if marker in (0, 1, 0xD8) or 0xD0 <= marker <= 0xD7:
                continue
            if marker in (0xD9, 0xDA):
                break
            size = struct.unpack('>H', b[i:i + 2])[0]
            if marker in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                h, w = struct.unpack('>HH', b[i + 3:i + 7])
                return {'width': w, 'height': h}
            i += size
    return {'width': None, 'height': None, 'pending': 'Formato nao decodificado pelo inspetor'}


def inspect(source):
    b = (ROOT / source).read_bytes()
    magic, version, length = struct.unpack('<4sII', b[:12])
    assert magic == b'glTF' and version == 2 and length == len(b), source
    chunks, p = {}, 12
    while p < len(b):
        size, kind = struct.unpack('<II', b[p:p + 8])
        chunks[kind] = b[p + 8:p + 8 + size]
        p += 8 + size
    g = json.loads(chunks[0x4E4F534A])
    binary = chunks.get(0x004E4942, b'')
    accessors = g.get('accessors', [])
    views = g.get('bufferViews', [])
    primitives = [p for m in g.get('meshes', []) for p in m['primitives']]
    positions = {p['attributes']['POSITION'] for p in primitives}
    tris = sum(accessors[p['indices']]['count'] // 3 if 'indices' in p else accessors[p['attributes']['POSITION']]['count'] // 3 for p in primitives if p.get('mode', 4) == 4)
    textures = []
    for i, image in enumerate(g.get('images', [])):
        if 'bufferView' not in image:
            textures.append({'image': i, 'uri': image.get('uri'), 'pending': 'Imagem externa'})
            continue
        v = views[image['bufferView']]
        start = v.get('byteOffset', 0)
        ib = binary[start:start + v['byteLength']]
        textures.append({'image': i, 'mime': image.get('mimeType'), 'bytes': len(ib), **dimensions(ib)})
    weights = []
    formats = {5121: ('B', 255), 5123: ('H', 65535), 5126: ('f', 1)}
    for index in sorted({v for p in primitives for k, v in p['attributes'].items() if k.startswith('WEIGHTS_')}):
        a = accessors[index]
        if 'bufferView' not in a or 'sparse' in a or a['componentType'] not in formats:
            weights.append({'accessor': index, 'pending': 'Layout nao suportado'})
            continue
        fmt, denominator = formats[a['componentType']]
        size = struct.calcsize('<4' + fmt)
        v = views[a['bufferView']]
        start = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        stride = v.get('byteStride', size)
        rows = [struct.unpack_from('<4' + fmt, binary, start + n * stride) for n in range(a['count'])]
        divisor = denominator if a.get('normalized') else 1
        totals = [sum(row) / divisor for row in rows]
        weights.append({'accessor': index, 'vertices': a['count'], 'slots': 4, 'maxNonzeroInThisSet': max(sum(w > 0 for w in row) for row in rows), 'sumMin': min(totals), 'sumMax': max(totals)})
    rig = []
    for s in g.get('skins', []):
        bind = None
        if 'inverseBindMatrices' in s:
            a = accessors[s['inverseBindMatrices']]
            v = views[a['bufferView']]
            start = v.get('byteOffset', 0) + a.get('byteOffset', 0)
            bind = hashlib.sha256(binary[start:start + a['count'] * 64]).hexdigest()
        rig.append({'nodes': [{k: g['nodes'][j].get(k) for k in ('name', 'children', 'matrix', 'translation', 'rotation', 'scale')} for j in s['joints']], 'inverseBindMatricesSha256': bind})
    return {
        'source': source, 'sha256': hashlib.sha256(b).hexdigest(), 'bytes': len(b),
        'verticesUniquePositionAccessors': sum(accessors[i]['count'] for i in positions),
        'triangles': tris, 'meshDefinitions': len(g.get('meshes', [])), 'primitives': len(primitives),
        'materials': len(g.get('materials', [])), 'geometryDrawsPerUnbatchedInstance': len(primitives),
        'actualFrameDrawCalls': None, 'skins': len(g.get('skins', [])),
        'jointsPerSkin': [len(s['joints']) for s in g.get('skins', [])], 'weightAccessors': weights,
        'textures': textures, 'animationNames': [a.get('name') for a in g.get('animations', [])],
        'embeddedLights': len(g.get('extensions', {}).get('KHR_lights_punctual', {}).get('lights', [])),
        'rigSignatureSha256': hashlib.sha256(json.dumps(rig, sort_keys=True).encode()).hexdigest() if rig else None,
        'retargetCompatibility': 'pendente de ensaio; assinatura/24 joints nao certificam compatibilidade',
    }


if __name__ == '__main__':
    print(json.dumps({'method': 'GLB JSON/accessors/BIN; vertices nao sao triangulos; chamadas de quadro nao medidas; apenas leitura', 'assets': [inspect(s) for s in SOURCES]}, ensure_ascii=False, indent=2))
