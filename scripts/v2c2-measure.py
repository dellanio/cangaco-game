"""V2-REF C2 — mede os quadros do pré-render HP-C (RGB + máscaras de ID por parte, MESMA oclusão do RGB).
Uso: POSES=S:parado:0,... python scripts/v2c2-measure.py <dir-com-rgb-*.png-e-ids-*.png> <saida.json> [--common]
Método (C01): alfa total (>=128) do IDLE (parado/0) da vista normalizado a 73 px e 48 px de altura; por padrão cada pose é normalizada pela própria altura (como C1);
com --common (H04b) a ESCALA é derivada UMA vez do idle por vista e aplicada igual a todas as poses (nenhum autozoom em ataque/morte). Só números: nenhum juízo de arte.
IDs: 1 gibão/pélvis · 2 lenço · 3 cabeça/pele · 4 copa · 5 aba · 6 braços · 7 luvas · 8 pernas · 9 botas · 10 cabo · 11 lâmina.
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image

D, OUT = sys.argv[1], sys.argv[2]
SKIN, METAL = np.array([0xB8, 0x8C, 0x66], float), np.array([0xD9, 0xCF, 0xBE], float)
Y = lambda rgb: 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]


def load(dn, st, i):
    rgb = np.array(Image.open(os.path.join(D, f"rgb-{dn}-{st}-{i:02d}.png")).convert("RGBA"))
    ids = np.array(Image.open(os.path.join(D, f"ids-{dn}-{st}-{i:02d}.png")).convert("RGBA"))
    return rgb, ids


COMMON = "--common" in sys.argv
_IDLE_H = {}


def idle_height(dn):
    if dn not in _IDLE_H:
        rgb = np.array(Image.open(os.path.join(D, f"rgb-{dn}-parado-00.png")).convert("RGBA"))
        ys, _ = np.nonzero(rgb[..., 3] >= 128)
        _IDLE_H[dn] = int(ys.max() + 1 - ys.min())
    return _IDLE_H[dn]


def crop_norm(rgb, ids, H, dn=None):
    """Recorta pelo alfa>=128 do ator inteiro e reduz uniformemente (LANCZOS no RGB, vizinho mais próximo nos IDs).
    Padrão: para altura H da própria pose. --common: fator H/altura_do_idle_da_vista para todas as poses (H final = altura da pose × fator)."""
    a = rgb[..., 3] >= 128
    ys, xs = np.nonzero(a)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    k = H / ((idle_height(dn)) if COMMON else (y1 - y0))
    w = max(1, round((x1 - x0) * k))
    H = max(1, round((y1 - y0) * k))
    r = Image.fromarray(rgb[y0:y1, x0:x1]).resize((w, H), Image.LANCZOS)
    i = Image.fromarray(ids[y0:y1, x0:x1, 0]).resize((w, H), Image.NEAREST)
    r = np.array(r)
    return r[..., :3].astype(float), r[..., 3] >= 128, np.array(i), k, (x0, y0)


def max_rect(mask, min_h, max_h=8):
    h, w = mask.shape
    best = (0, 0)
    for top in range(h):
        for hh in range(min_h, min(h - top, max_h) + 1):
            col = mask[top:top + hh].all(axis=0)
            run = m = 0
            for v in col:
                run = run + 1 if v else 0
                m = max(m, run)
            if m > best[0]:
                best = (m, hh)
    return best


def runs_h(m):
    out = 0
    for row in m:
        run = 0
        for v in row:
            run = run + 1 if v else 0
            out = max(out, run)
    return out


def blade_geometry(ids_n, rgb_n):
    """Eixo da lâmina (PCA da máscara), largura PERPENDICULAR no trecho médio (30–70 % do comprimento) da lâmina inteira e da banda clara, ponta e vetor mão→ponta (y para cima)."""
    bl = ids_n == 11
    if bl.sum() < 6:
        return None
    ys, xs = np.nonzero(bl)
    P = np.stack([xs + 0.5, ys + 0.5], 1)
    c = P.mean(0)
    w, v = np.linalg.eigh(np.cov((P - c).T))
    ax = v[:, 1]
    hd = ids_n == 10
    if hd.sum():
        hy, hx = np.nonzero(hd)
        hand = np.array([hx.mean() + 0.5, hy.mean() + 0.5])
    else:
        hand = P[np.argmin((P - c) @ ax)]
    if (P.mean(0) - hand) @ ax < 0:
        ax = -ax
    s = (P - hand) @ ax
    perp = np.array([-ax[1], ax[0]])
    t = (P - hand) @ perp
    L0, L1 = s.min(), s.max()
    sel = (s >= L0 + 0.3 * (L1 - L0)) & (s <= L0 + 0.7 * (L1 - L0))
    wid_all = float(t[sel].max() - t[sel].min() + 1) if sel.any() else 0.0
    # largura da banda clara: por fatia ao longo do eixo (passo 1 px), extensão perpendicular dos pixels de metal
    mt = np.linalg.norm(rgb_n[ys, xs] - METAL, axis=1) <= 32
    widths = []
    for s0 in np.arange(L0 + 0.3 * (L1 - L0), L0 + 0.7 * (L1 - L0), 1.0):
        m = mt & (s >= s0) & (s < s0 + 1.0)
        if m.sum():
            widths.append(float(t[m].max() - t[m].min() + 1))
    tip = P[np.argmax(s)]
    vec = (tip - hand) * np.array([1, -1])
    return dict(banda_clara_perp_mediana_px=round(float(np.median(widths)), 1) if widths else 0.0,
                lamina_inteira_perp_px=round(wid_all, 1), comprimento_px=round(float(L1 - L0), 1),
                vetor_mao_ponta_px=[round(float(vec[0]), 1), round(float(vec[1]), 1)], angulo_graus=round(math.degrees(math.atan2(vec[1], vec[0])), 1),
                tip=[float(tip[0]), float(tip[1])])


def tip_separation(ids_n, a_n, tip):
    """Distância da ponta ao pixel mais próximo de OUTRA parte do ator (não cabo/lâmina), em px da escala normalizada."""
    body = a_n & (ids_n != 10) & (ids_n != 11) & (ids_n != 0)
    ys, xs = np.nonzero(body)
    if not len(xs):
        return None
    d = np.hypot(xs + 0.5 - tip[0], ys + 0.5 - tip[1])
    j = int(np.argmin(d))
    return round(float(d[j]), 1), int(ids_n[ys[j], xs[j]])


def measure_pose(dn, st, i, Hs=(73, 48)):
    rgb, ids = load(dn, st, i)
    res = {}
    for H in Hs:
        Hn = H
        r, a, idn, k, _ = crop_norm(rgb, ids, H, dn)
        H = r.shape[0]
        e = {}
        e["escala_px_por_px_nativo"] = round(float(k), 4); e["largura_alfa_px"] = int(a.any(axis=0).sum()); e["altura_alfa_px"] = int(a.any(axis=1).sum())
        head = (idn == 3)
        sk = head & (np.linalg.norm(r - SKIN, axis=2) <= 40) & a
        w, h = max_rect(sk, 2 if Hn == 48 else 3)
        e["janela_pele_visivel_wxh"] = [int(w), int(h)]
        # pele em RGB (como o gate: terço superior) para comparação
        sk2 = (np.linalg.norm(r - SKIN, axis=2) <= 40) & a
        w2, h2 = max_rect(sk2[: int(H * 0.45)], 2 if Hn == 48 else 3)
        e["janela_pele_rgb_terco_superior_wxh"] = [int(w2), int(h2)]
        br = idn == 5
        if br.any():
            ys, xs = np.nonzero(br)
            e["aba_largura_px"] = int(xs.max() - xs.min() + 1)
            cols = np.arange(br.shape[1])
            low = np.full(br.shape[1], -1)
            for x in cols:
                yy = np.nonzero(((idn == 4) | (idn == 5))[:, x])[0]
                if len(yy):
                    low[x] = yy.max()
            xs0, xs1 = xs.min(), xs.max()
            span = xs1 - xs0 + 1
            cen = [low[x] for x in range(xs0 + int(span * 0.4), xs0 + int(span * 0.6) + 1) if low[x] >= 0]
            lft = [low[x] for x in range(xs0, xs0 + max(2, int(span * 0.15))) if low[x] >= 0]
            rgt = [low[x] for x in range(xs1 - max(2, int(span * 0.15)), xs1 + 1) if low[x] >= 0]
            if cen and lft and rgt:
                e["ponta_U_acima_do_centro_frontal_px"] = [int(max(cen) - max(lft)), int(max(cen) - max(rgt))]
        hh = (idn == 3) | (idn == 4) | (idn == 5)
        ys, xs = np.nonzero(hh)
        top = ys.min()
        # cabeça anatômica: pele; conjunto = cabeça+chapéu (do topo do chapéu ao queixo = fim da pele da cabeça no id 3 abaixo do pescoço)
        e["cabeca_mais_chapeu_altura_px"] = int(ys.max() - ys.min() + 1)
        sk_rows = np.nonzero((idn == 3).any(axis=1))[0]
        e["cabeca_pele_altura_px"] = int(sk_rows.max() - sk_rows.min() + 1) if len(sk_rows) else 0
        to = idn == 1
        if to.any():
            ys, xs = np.nonzero(to)
            e["tronco_largura_px"] = int(xs.max() - xs.min() + 1)
            front = r[to]
            yv = Y(front)
            med = float(np.median(yv))
            # faixas claras do gibão: pixels > mediana+18 em Y', maior corrida horizontal e fração
            m = np.zeros(to.shape, bool); m[to] = yv > med + 18
            e["gibao_mediana_Y"] = round(med, 1)
            e["gibao_acentos_claros_fracao"] = round(float(m.sum() / to.sum()), 3)
            e["gibao_maior_faixa_clara_horizontal_px"] = int(runs_h(m))
            md = np.zeros(to.shape, bool); md[to] = yv < med - 18
            e["gibao_linhas_escuras_maior_corrida_px"] = int(runs_h(md))
        bg = blade_geometry(idn, r)
        if bg:
            tip = bg.pop("tip")
            e["lamina"] = bg
            sep = tip_separation(idn, a, tip)
            e["lamina"]["ponta_ate_outra_parte_px_e_id"] = sep
        # medianas Y' por região (ordem de valores do contrato §3)
        med = {}
        for nm, m in (("pele", (idn == 3) & (np.linalg.norm(r - SKIN, axis=2) <= 40)), ("couro_gibao", idn == 1), ("calca", idn == 8), ("chapeu", (idn == 4) | (idn == 5)),
                      ("lamina_face", (idn == 11) & (np.linalg.norm(r - METAL, axis=2) <= 32))):
            m = m & a
            if m.sum() >= 3:
                med[nm] = round(float(np.median(Y(r[m]))), 1)
        e["mediana_Yprime"] = med
        res[f"{Hn}px"] = e
    return res


if __name__ == "__main__":
    which = [("S", "parado", 0), ("SE", "parado", 0)]
    extra = os.environ.get("POSES")
    if extra:
        which = [tuple(x.split(":")[:2]) + (int(x.split(":")[2]),) for x in extra.split(",")]
    out = {}
    for dn, st, i in which:
        out[f"{dn}/{st}/{i}"] = measure_pose(dn, st, i)
    json.dump(out, open(OUT, "w"), indent=1, ensure_ascii=False)
    print(json.dumps(out, indent=1, ensure_ascii=False))
