#!/usr/bin/env python3
"""Rechnet alle Bilder des Saalplans (maler.c) nach auslieferung/saal/*.webp und schreibt
die Maße nach erzeuger/saal/bilder.json. Dauer: rund 20-40 Minuten auf zwei Kernen.
Aufruf: python3 erzeuger/saal/erzeuge-saalbilder.py [nur-diese-namen ...]
Braucht gcc und Pillow. Die Bilder liegen im Verzeichnis - zum Ausliefern muss das nie laufen."""
import json, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
HIER = os.path.dirname(os.path.abspath(__file__)); ZIEL = os.path.join(HIER, "..", "..", "auslieferung", "saal")
U = 128; TMP = tempfile.mkdtemp(); PROG = os.path.join(TMP, "maler")
AUFTRAG = []
for n in (6, 8, 9, 10, 11, 12): AUFTRAG.append((f"rund{n}", "r", max(4.2, n * 5 / 6.283185307 - 1.7) * .125, 0, 0, 0, 180))
for n, h in ((8, 4.4), (12, 6.6)): AUFTRAG.append((f"eckig{n}", "e", h * .125, h * .125, 0, 0, 180))
for n, h in ((6, 7), (8, 9.25), (10, 11.5), (12, 13.75)): AUFTRAG.append((f"lang{n}", "e", h * .125, .4, 0, 0, 180))
AUFTRAG += [("gedeck", "t", 0, 0, 0, 0, 400), ("pflanze", "p", 0, 0, 0, 0, 160), ("herd", "h", 0, 0, 0, 0, 180), ("hocker", "b", 0, 0, 0, 0, 250)]
for var in range(4):
    for k in range(16): AUFTRAG.append((f"s{var}-{k}", "s", 0, 0, var, k * 22.5, 160))
AUFTRAG.append(("wagen", "w", 0, 0, 0, 0, 110))
def rand(im):
    """Schatten, der bis an den Bildrand reicht, läuft dort weich aus - sonst sähe man eine Kante."""
    a = np.array(im).astype(float); h, w = a.shape[:2]; y = np.minimum(np.arange(h), h - 1 - np.arange(h)); x = np.minimum(np.arange(w), w - 1 - np.arange(w))
    m = np.clip(np.minimum(y[:, None], x[None]) / 10, 0, 1); dunkel = (a[..., :3].max(2) < 12) & (a[..., 3] < 225)
    a[..., 3] = np.where(dunkel, a[..., 3] * m, a[..., 3]); return Image.fromarray(a.astype("uint8"))
def eins(a):
    name, art, x, y, z, w, spp = a; roh = os.path.join(TMP, name)
    r = subprocess.run([PROG, art, str(x), str(y), str(z), str(w), str(U), str(spp), roh], capture_output=True, text=True, check=True).stdout.split()
    b, h = int(r[0]), int(r[1]); im = Image.frombytes("RGBA", (b, h), open(roh, "rb").read())
    k = im.getchannel("A").point(lambda v: 255 if v > 5 else 0).getbbox(); rand(im.crop(k)).save(os.path.join(ZIEL, name + ".webp"), quality=84, alpha_quality=90, method=6)
    print(name, flush=True)
    return name, [k[2] - k[0], k[3] - k[1], round(float(r[2]) - k[0], 1), round(float(r[3]) - k[1], 1)]
if __name__ == "__main__":
    subprocess.run(["gcc", "-O3", "-march=native", "-ffast-math", "-w", "-o", PROG, os.path.join(HIER, "maler.c"), "-lm"], check=True)
    os.makedirs(ZIEL, exist_ok=True); datei = os.path.join(HIER, "bilder.json"); alt = json.load(open(datei)) if os.path.exists(datei) else {}
    nur = set(sys.argv[1:]); liste = [a for a in AUFTRAG if not nur or a[0] in nur]
    with ThreadPoolExecutor(2) as pool: alt.update(dict(pool.map(eins, liste)))
    json.dump(alt, open(datei, "w"), separators=(",", ":")); print("fertig", len(alt))
