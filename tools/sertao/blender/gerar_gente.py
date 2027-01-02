"""blender -b --factory-startup -P tools/sertao/blender/gerar_gente.py -- [id ...]  -> public/sertao-novo/gente/"""
import json
import os
import struct
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import malha  # noqa: E402
import poses  # noqa: E402
from gente import CIVIS, JEITO, MERCENARIOS, MILITARES, montar  # noqa: E402

SAIDA = os.path.normpath(os.path.join(AQUI, '..', '..', '..', 'public', 'sertao-novo', 'gente'))
TETO, TETO_MONTADO = (1800, 600, 300), (3200, 900, 450)


def main():
    pedidos = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    os.makedirs(SAIDA, exist_ok=True)
    ruim = poses.conferir_apoio() + poses.conferir_ritmo()
    if not pedidos or 'poses' in pedidos: print('POSES', poses.gravar_tudo(SAIDA))
    todas = {**CIVIS, **MILITARES, **MERCENARIOS}
    for ident in [p for p in pedidos if p != 'poses'] or ([] if pedidos else todas):
        niveis, contas = [], []
        teto = TETO_MONTADO if todas[ident].get('cavalo') else TETO
        for nivel in (0, 1, 2):
            m, r = montar(ident, nivel)
            # as marcas de pele e roupa moram em `parte`; a conta de sombra precisa ver o corpo inteiro parado
            partes = [f['parte'] for f in m.faces]
            for f in m.faces: f['parte'] = 0; f['obra'] = (f['obra'][0], 9.0)
            m.oclusao(raios=24, alcance=.22)
            for f, p in zip(m.faces, partes): f['parte'] = p
            niveis.append((f'nivel{nivel}', m))
            contas.append(m.triangulos())
            if contas[-1] > teto[nivel]: ruim.append(f'{ident} nivel{nivel}: {contas[-1]} > {teto[nivel]}')
        jeito = JEITO.get(r.get('arma'), 'civil') if ident not in CIVIS else 'civil'
        malha.gravar_glb(os.path.join(SAIDA, f'{ident}.glb'), niveis, {'id': ident, 'familia': 'montado' if r.get('cavalo') else 'pe', 'jeito': jeito})
        if ident == "militia":
            import troncos
            troncos.gravar(os.path.join(SAIDA, "militia.glb"))
        print('GENTE', json.dumps({'id': ident, 'triangulos': contas, 'jeito': jeito}))
    if ruim:
        print('ESTOURO', '; '.join(ruim))
        sys.exit(3)


main()
