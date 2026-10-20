"""Monta as folhas de evidência V2-REF a partir de frames/ (scripts/v2-evidence.mjs). Uso: python scripts/v2-montage.py <pasta v2-ref> <atlas.png>  (Pillow)."""
import json
import os
import sys

from PIL import Image, ImageDraw

D = sys.argv[1]
ATLAS = sys.argv[2] if len(sys.argv) > 2 else None
SAND = (201, 151, 75)
F = os.path.join(D, "frames")
CLIPS = {
    "parado": ["parado-0", "parado-0.5"],
    "andar": ["andar-0", "andar-0.25", "andar-0.5", "andar-0.75"],
    "atacar": ["atacar-0ms", "atacar-60ms", "atacar-150ms", "atacar-300ms"],
    "morrer": ["morrer-0ms", "morrer-200ms", "morrer-450ms", "morrer-700ms", "morrer-assentado"],
}


def alpha_bbox(im):
    return im.getchannel("A").point(lambda a: 255 if a >= 128 else 0).getbbox()


def sheet(tag, dr, zoom=2):
    frames = {n: Image.open(os.path.join(F, f"{tag}-{dr}-{n}.png")).convert("RGBA") for names in CLIPS.values() for n in names}
    boxes = [alpha_bbox(im) for im in frames.values()]
    boxes = [b for b in boxes if b]
    pad = 8
    # janela comum: união dos bboxes ancorada no pé (mesma escala em todos os quadros)
    x0 = min(b[0] for b in boxes) - pad; x1 = max(b[2] for b in boxes) + pad
    y0 = min(b[1] for b in boxes) - pad; y1 = max(b[3] for b in boxes) + pad
    w, h = (x1 - x0) * zoom, (y1 - y0) * zoom
    cols = max(len(v) for v in CLIPS.values())
    lab_h = 16
    out = Image.new("RGB", (cols * w, len(CLIPS) * (h + lab_h)), SAND)
    dd = ImageDraw.Draw(out)
    for r, (clip, names) in enumerate(CLIPS.items()):
        for c, n in enumerate(names):
            im = frames[n].crop((x0, y0, x1, y1)).resize((w, h), Image.NEAREST)
            bg = Image.new("RGBA", im.size, SAND + (255,)); bg.alpha_composite(im)
            out.paste(bg.convert("RGB"), (c * w, r * (h + lab_h) + lab_h))
            dd.text((c * w + 4, r * (h + lab_h) + 2), f"{tag} {dr.upper()}  {n}", fill=(0, 0, 0))
    path = os.path.join(D, f"folha-poses-{tag}-{dr}.png")
    out.save(path)
    return path, (w, h)


made = []
for tag in ("desktop", "mobile"):
    for dr in ("s", "se"):
        try:
            made.append(sheet(tag, dr, zoom=2 if tag == "desktop" else 3))
        except FileNotFoundError as e:
            print("faltou", e)

# albedo × final: atlas pintado | ator sem luz (lab) | ator na cena (jogo, iso desktop início)
try:
    lab = Image.open(os.path.join(F, "albedo-sem-luz.png")).convert("RGBA")
    b = alpha_bbox(lab)
    lab_c = lab.crop((b[0] - 10, b[1] - 10, b[2] + 10, b[3] + 10))
    game = Image.open(os.path.join(D, "desktop-iso-inicio.png")).convert("RGB")
    meta = json.load(open(os.path.join(D, "v2-evidence-log.json")))
    panels = []
    if ATLAS and os.path.exists(ATLAS):
        panels.append(("atlas pintado 1024² (albedo, sem luz)", Image.open(ATLAS).convert("RGB").resize((512, 512), Image.LANCZOS)))
    k = 4
    bg = Image.new("RGBA", lab_c.size, SAND + (255,)); bg.alpha_composite(lab_c)
    panels.append(("ator sem cena (lab, iso pianco34→iso real, sem luz)", bg.convert("RGB").resize((lab_c.width * k // 2, lab_c.height * k // 2), Image.NEAREST)))
    fp = meta["metrics"]["desktopCabraPx"]
    cx, cy = int(fp["x"]), int(fp["y"])
    gc = game.crop((cx - 70, cy - 170, cx + 70, cy + 25)).resize((140 * 3, 195 * 3), Image.NEAREST)
    panels.append(("ator na cena (jogo, câmera canônica 1×, recorte 3×)", gc))
    H = max(p[1].height for p in panels if p[1] is not None) + 40
    sheet_ = Image.new("RGB", (512 + lab_c.width * k // 2 + 20 + 520, H), (40, 30, 25))
    x = 0
    dd = ImageDraw.Draw(sheet_)
    for title, im in panels:
        if im is None:
            continue
        sheet_.paste(im, (x, 24)); dd.text((x + 4, 6), title, fill=(237, 227, 208)); x += im.width + 10
    sheet_.save(os.path.join(D, "albedo-sem-luz-x-final.png"))
    made.append(("albedo-sem-luz-x-final.png", sheet_.size))
except Exception as e:  # noqa: BLE001
    print("albedo×final:", e)

# baseline × proposta mobile
try:
    names = ["mobile-iso-inicio", "proposta-mobile-duelo", "proposta-mobile-panorama"]
    ims = [Image.open(os.path.join(D, f"{n}.png")).convert("RGB") for n in names]
    out = Image.new("RGB", (sum(i.width for i in ims) + 20, ims[0].height + 24), (40, 30, 25))
    x = 0
    dd = ImageDraw.Draw(out)
    for n, im in zip(["BASELINE canônica (390×844, span 17,5)", "PROPOSTA duelo (span 14,0)", "PROPOSTA panorama (span 17,5)"], ims):
        out.paste(im, (x, 24)); dd.text((x + 4, 6), n, fill=(237, 227, 208)); x += im.width + 10
    out.save(os.path.join(D, "proposta-mobile-comparativo.png"))
    made.append(("proposta-mobile-comparativo.png", out.size))
except Exception as e:  # noqa: BLE001
    print("proposta:", e)
print(made)
