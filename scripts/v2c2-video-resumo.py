"""Resumo temporal dos vídeos V2-REF C2: offsets, marcos (andar/atacar/queda/assentou) em ms de vídeo, tempo de sim e relógio de apresentação. Uso: python scripts/v2c2-video-resumo.py <pasta video>"""
import glob, json, sys
D = sys.argv[1]
out = {}
for f in sorted(glob.glob(D + "/*-seed*.json")):
    d = json.load(open(f)); s = d["samples"]
    def first(pred):
        for i, x in enumerate(s):
            if pred(x): return dict(amostra=i, videoMs=x["videoMs"], sim_s=x["sim"], presT_s=x["presT"])
    out[f.split("/")[-1]] = dict(amostras=len(s), durMsAprox=d["durMsAproxVideo"], reducedMotionNaPagina=s[0]["reducedMotion"], fx_final=s[-1]["fx"],
        primeiro_andar=first(lambda x: any(e["k"] == "axe_fighter" and e["anim"] == "andar" for e in x["ents"])),
        primeiro_atacar=first(lambda x: any(e["k"] == "axe_fighter" and e["anim"] == "atacar" for e in x["ents"])),
        primeira_queda=first(lambda x: any(v["k"] == "axe_fighter" and v["dead"] for v in x["views"])),
        assentou=first(lambda x: any(v["k"] == "axe_fighter" and v["settled"] for v in x["views"])),
        fps_p50_swiftshader=d["perf"]["fpsP50"], software=d["perf"]["softwareRenderer"],
        nota="videoMs = ms desde a criação do contexto (início do arquivo ±300 ms); sim_s = tempo de jogo; presT_s = relógio de apresentação; sem reinício automático: o JSON cobre exatamente o vídeo")
json.dump(out, open(D + "/resumo-temporal.json", "w"), indent=1, ensure_ascii=False)
