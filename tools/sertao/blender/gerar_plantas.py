"""blender -b --factory-startup -P tools/sertao/blender/gerar_plantas.py -- [id ...]  -> public/sertao-novo/plantas/<id>.glb"""
import json
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from malha import Malha, gravar_glb  # noqa: E402
from plantas import PLANTAS  # noqa: E402

SAIDA = os.path.normpath(os.path.join(AQUI, '..', '..', '..', 'public', 'sertao-novo', 'plantas'))


def main():
    pedidos = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    os.makedirs(SAIDA, exist_ok=True)
    ruim = []
    for ident in pedidos or PLANTAS:
        desenhar, balanca, teto = PLANTAS[ident]
        niveis, contas = [], []
        for nivel in (0, 1, 2):
            m = Malha(ident, nivel)
            desenhar(m)
            for f in m.faces: f['obra'] = (0.001, 9.0)
            # a oclusao pula peca movel: a copa balanca inteira, entao aqui ela conta como parada
            partes = [f['parte'] for f in m.faces]
            for f in m.faces: f['parte'] = 0
            m.oclusao(raios=32 if nivel == 0 else 16, alcance=0.5)
            for f, p in zip(m.faces, partes): f['parte'] = p
            niveis.append((f'nivel{nivel}', m))
            contas.append(m.triangulos())
            if contas[-1] > teto[nivel]: ruim.append(f'{ident} nivel{nivel}: {contas[-1]} > {teto[nivel]}')
        gravar_glb(os.path.join(SAIDA, f'{ident}.glb'), niveis, {'id': ident})
        print('PLANTA', json.dumps({'id': ident, 'triangulos': contas}))
    if ruim:
        print('ESTOURO', '; '.join(ruim))
        sys.exit(3)


main()
