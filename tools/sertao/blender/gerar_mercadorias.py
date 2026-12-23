"""blender -b --factory-startup -P tools/sertao/blender/gerar_mercadorias.py -- [id ...]  -> public/sertao-novo/mercadorias/"""
import json
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import malha  # noqa: E402
from mercadorias import TODAS, montar  # noqa: E402

RAIZ = os.path.normpath(os.path.join(AQUI, '..', '..', '..'))
SAIDA = os.path.join(RAIZ, 'public', 'sertao-novo', 'mercadorias')
TETO = (700, 260, 90)

pedidos = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
os.makedirs(SAIDA, exist_ok=True)
ruim = []
dado = [x if isinstance(x, str) else x['id'] for x in json.load(open(os.path.join(RAIZ, 'data', 'economy.json'), encoding='utf8'))['mercadorias']]
# a colheita que volta do campo nas costas e nao e mercadoria: a cana, que vira cachaca dentro da casa
for carga in json.load(open(os.path.join(RAIZ, 'data', 'gesto-do-trabalho.json'), encoding='utf8'))['colheitaPorPredio'].values():
    if carga not in dado: dado.append(carga)
if set(dado) - set(TODAS): ruim.append(f'sem modelo: {sorted(set(dado) - set(TODAS))}')
for ident in pedidos or dado:
    niveis, contas = [], []
    for nivel in (0, 1, 2):
        m = montar(ident, nivel)
        m.oclusao(raios=24, alcance=.25)
        # sempre de pe: fora das etapas da obra e da ruina
        for f in m.faces: f['obra'] = (0.001, 9.0)
        niveis.append((f'nivel{nivel}', m))
        contas.append(m.triangulos())
        if contas[-1] > TETO[nivel]: ruim.append(f'{ident} nivel{nivel}: {contas[-1]} > {TETO[nivel]}')
    malha.gravar_glb(os.path.join(SAIDA, f'{ident}.glb'), niveis, {'id': ident})
    print('CARGA', json.dumps({'id': ident, 'triangulos': contas}))
if ruim:
    print('ESTOURO', '; '.join(ruim))
    sys.exit(3)
