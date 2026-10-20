"""Manifesto de geração V2-REF C2 (HP-C): scripts + hashes, sheets, perfis, direções, clipes, tempos, pivôs, footprint e memória.
Uso: python art/blender/../../scripts/v2c2-manifest.py <saida.json>   (roda no venv com bpy 5.2.2 para ler PRM/PRES)."""
import hashlib
import json
import os
import sys
import platform

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, ".."))
sys.path.insert(0, os.path.join(REPO, "art", "blender")); sys.path.insert(0, os.path.join(REPO, "art", "blender", "lib"))
import bpy  # noqa: E402
import cabra_model as M  # noqa: E402
import cabra_sheet as S  # noqa: E402

OUT = sys.argv[1]
sha = lambda p: hashlib.sha256(open(p, "rb").read()).hexdigest()
rel = lambda p: os.path.relpath(p, REPO).replace("\\", "/")
files = lambda pats: [p for p in pats if os.path.exists(os.path.join(REPO, p))]
scripts = files(["art/blender/cabra_sheet.py", "art/blender/cabra_blade.py", "art/blender/blade_comp.json", "art/blender/cabra_model.py", "art/blender/cabra.py", "art/blender/cabra_uvcheck.py", "art/blender/mini_cena.py", "art/blender/lib/blkit.py", "art/blender/lib/proj.py",
                 "scripts/v2c2-measure.py", "scripts/v2c1-measure.py", "scripts/v2c2-mips.py", "scripts/v2c2-evidence.mjs", "scripts/v2c2-minicena.mjs", "scripts/v2c2-minicena-analyze.py", "scripts/v2c2-video.mjs",
                 "src/game/pianco/spriteChar.ts", "src/game/pianco/glbChar.ts", "src/game/pianco/views.ts"])
man = dict(
    marco="V2-REF C2 — HP-C Cabra (card t_8288e090, base pkg/t_4aed36be 18272f8)", ferramenta=dict(blender="bpy " + bpy.app.version_string, python=platform.python_version(), motor="Cycles CPU", amostras=32, filtro_px=1.5,
               material="Emission(atlas sRGB) — sem luz, sem sombra solar; view transform Standard; fundo transparente; RGB dilatado 6 px depois; atlas fonte 1024² (pad 8)"),
    camera=dict(arquivo="golden-scene/camera.json", sha256=sha(os.path.join(REPO, "golden-scene", "camera.json")), esperado="33e5e45936e12a4c4ffdc191718c70397c6f52a68193f7ad7ab955f4c8c9c0a7"),
    scripts={p: sha(os.path.join(REPO, p)) for p in scripts},
    parametros_forma_PRM={k: (list(v) if isinstance(v, tuple) else v) for k, v in M.PRM.items()},
    camada_de_apresentacao_por_vista_PRES=S.PRES,
    compensacao_facao_H04b=dict(arquivo="art/blender/blade_comp.json", metodo="osso weapon: rotação extra (Euler XYZ do jogo, rad) por perfil/direção/estado/amostra, resolvida por busca (Nelder-Mead) em art/blender/cabra_blade.py; só a direção S; 7 direções restantes bit-idênticas ao C1", valores=S.BLADE_COMP),
    direcoes=S.DIRS,
    convencao="S = ator olha para a câmera do perfil; giro S→SE→E… para a direita da tela; ator girado em Y (nunca espelhado); direção relativa ator–vista (spriteChar.directionIndex)",
    amostras_por_acao={st: dict(quadros=len(v["times"]), periodo_s=v["period"], tempos_s=[round(t, 4) for t in v["times"]], laco=v["loop"]) for st, v in S.SAMPLES.items()},
    fonte_original_quadros=dict(parado=1, andar=8, atacar=8, morrer=12, nota="atacar: 6 amostras em 300 ms (0, 60, 100, 150, 220, 290); morrer: 5 amostras em 700 ms; o quadro final é retido"),
    perfis={},
)
for prof in ("iso", "pianco34"):
    jp = os.path.join(REPO, "public", "sprites", f"cabra-{prof}.json")
    png = os.path.join(REPO, "public", "sprites", f"cabra-{prof}.png")
    meta = json.load(open(jp))
    w, h = meta["atlas"]["w"], meta["atlas"]["h"]
    bytes_gpu = w * h * 4
    cells = meta["state_cells"]
    man["perfis"][prof] = dict(
        arquivo=rel(png), sha256_png=sha(png), bytes_png=os.path.getsize(png), json=rel(jp), sha256_json=sha(jp), dimensoes=[w, h], quadros=meta["quads"],
        ppu_px_por_unidade_de_tela=meta["ppu"], ppu_nativo_1280x720=meta["native_ppu"], razao_densidade_vs_nativo=round(meta["ppu"] / meta["native_ppu"], 3),
        pivo="base-centro do ator (ponto do chão sob o ator) em pixel fixo por célula; pivô e retângulo registrados por (direção/estado) em state_cells",
        celulas_por_estado_direcao={k: dict(w=v["w"], h=v["h"], pivo_px=v["pivot"]) for k, v in cells.items()},
        footprint=dict(RGBA8_sem_mips_bytes=bytes_gpu, RGBA8_sem_mips_MiB=round(bytes_gpu / 1048576, 2), RGBA8_com_cadeia_de_mips_MiB=round(bytes_gpu * 4 / 3 / 1048576, 2), mips_usados_no_runtime=False,
                       motivo_sem_mips="margem transparente de 3–5 px entre quadros: mips ≥ 2 trariam alfa do vizinho (c04-mips-vazamento.json); câmera fixa, minificação máxima ≈ 0,7×"),
        carregamento="só o perfil ativo fica na GPU (useProfile troca a textura do material compartilhado e descarta a anterior)",
    )
json.dump(man, open(OUT, "w"), indent=1, ensure_ascii=False)
print("ok", OUT)
