"""blender -b --factory-startup -P tools/sertao/blender/gerar_predios.py -- [id ...]

Gera `public/sertao-novo/predios/<id>.glb` com tres niveis de detalhe e confere o orcamento de triangulos de cada um.
"""
import json
import os
import sys
import time

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from casa import marcos  # noqa: E402
from malha import Malha, gravar_glb  # noqa: E402
from acervo_de_predios import PREDIOS  # noqa: E402
from fachadas import acabamentos

TETO = (5000, 1200, 200)
RAIZ = os.path.normpath(os.path.join(AQUI, '..', '..', '..'))
SAIDA = os.path.join(RAIZ, 'public', 'sertao-novo', 'predios')


def main():
    pedidos = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    os.makedirs(SAIDA, exist_ok=True)
    ruim = []
    for ident in pedidos or PREDIOS:
        inicio = time.time()
        largo, fundo, desenhar = PREDIOS[ident]
        niveis = []
        for nivel in (0, 1, 2):
            m = Malha(ident, nivel)
            desenhar(m)
            acabamentos(m)
            marcos(m, largo, fundo)
            m.poupar()
            m.entortar()
            m.oclusao(raios=40 if nivel == 0 else 24)
            niveis.append((f'nivel{nivel}', m))
        perto = niveis[0][1]
        gravar_glb(os.path.join(SAIDA, f'{ident}.glb'), niveis, {'id': ident, 'lote': [largo, fundo], 'ancoras': perto.ancoras, 'partes': perto.partes})
        contas = []
        for n, (_, m) in enumerate(niveis):
            # conta tudo o que vai no arquivo, com andaime e entulho: a placa processa ate o que a obra esconde
            conta = sum(len(f['p']) - 2 for f in m.faces)
            contas.append(conta)
            if conta > TETO[n]: ruim.append(f'{ident} nivel{n}: {conta} > {TETO[n]}')
        print('PREDIO', json.dumps({'id': ident, 'triangulos': contas, 'segundos': round(time.time() - inicio, 1)}))
    if ruim:
        print('ESTOURO', '; '.join(ruim))
        sys.exit(3)


main()
