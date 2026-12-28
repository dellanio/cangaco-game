"""blender -b --factory-startup -P tools/sertao/blender/gerar_cenario.py -- [id ...]  -> public/sertao-novo/cenario/<id>.glb"""
import json
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from malha import Malha, gravar_glb  # noqa: E402
from cenario import CENARIO  # noqa: E402

SAIDA = os.path.normpath(os.path.join(AQUI, '..', '..', '..', 'public', 'sertao-novo', 'cenario'))


def main():
    pedidos = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    os.makedirs(SAIDA, exist_ok=True)
    ruim = []
    for ident in pedidos or CENARIO:
        desenhar, teto = CENARIO[ident]
        niveis, contas = [], []
        for nivel in (0, 1, 2):
            m = Malha(ident, nivel)
            desenhar(m)
            # o cenario nasce pronto e nao cai: vale em qualquer ponto da obra
            for f in m.faces: f['obra'] = (0.001, 9.0); f['dano'] = 9.0
            m.oclusao(raios=32 if nivel == 0 else 16, alcance=0.6)
            niveis.append((f'nivel{nivel}', m))
            contas.append(m.triangulos())
            if contas[-1] > teto[nivel]: ruim.append(f'{ident} nivel{nivel}: {contas[-1]} > {teto[nivel]}')
        gravar_glb(os.path.join(SAIDA, f'{ident}.glb'), niveis, {'id': ident, 'ancoras': niveis[0][1].ancoras, 'partes': niveis[0][1].partes})
        print('CENARIO', json.dumps({'id': ident, 'triangulos': contas}))
    if ruim:
        print('ESTOURO', '; '.join(ruim))
        sys.exit(3)


main()
