#!/usr/bin/env python3
"""Böden und Flächen des Saalplans als nahtlose Kacheln (selbst gerechnet, nichts Fremdes).
128 px je Meter. Aufruf: python3 erzeuger/saal/erzeuge-boeden.py  ->  auslieferung/saal/b-*.webp"""
import os, numpy as np
from PIL import Image
ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "auslieferung", "saal"); os.makedirs(ZIEL, exist_ok=True)
Z = np.random.default_rng(7)
def rausch(h, w, gy, gx):
    """nahtloses, weiches Rauschen mit gy x gx Stützstellen"""
    g = Z.random((gy, gx)); y = np.arange(h) * gy / h; x = np.arange(w) * gx / w
    yi, xi = y.astype(int), x.astype(int); f = lambda t: t * t * (3 - 2 * t); fy, fx = f(y - yi)[:, None], f(x - xi)[None]
    a, b = g[yi][:, xi], g[yi][:, (xi + 1) % gx]; c, d = g[(yi + 1) % gy][:, xi], g[(yi + 1) % gy][:, (xi + 1) % gx]
    return a * (1 - fy) * (1 - fx) + b * (1 - fy) * fx + c * fy * (1 - fx) + d * fy * fx
def sichern(name, bild): Image.fromarray((np.clip(bild, 0, 1) * 255 + .5).astype("uint8")).save(os.path.join(ZIEL, name + ".webp"), quality=82, method=6)
N = 512
# Eichendielen: 16 cm breit, versetzt, 4 x 4 m
im = np.zeros((N, N, 3)); r = 0
for k in range(25):
    y0, y1 = round(k * N / 25), round((k + 1) * N / 25); h = y1 - y0; v = int(Z.integers(0, N)); laenge = [int(N * .56), N - int(N * .56)]; x = v
    for l in laenge:
        ton = np.array([.60, .405, .235]) * (.80 + .34 * Z.random()) * np.array([1, .97 + .05 * Z.random(), .92 + .12 * Z.random()])
        g = .55 * rausch(h, l, max(2, h // 3), 5) + .45 * rausch(h, l, h, 14); welle = rausch(h, l, 3, 3)
        m = ton[None, None] * (.80 + .30 * g + .10 * welle)[..., None]
        m[0] *= .55; m[-1] *= .82; m[:, 0] *= .5; m[:, 1] *= .8
        for i in range(l): im[y0:y1, (x + i) % N] = m[:, i]
        x += l
sichern("b-holz", im)
# Terrasse: Natursteinplatten 1 x 0,5 m versetzt
im = np.zeros((N, N, 3)); fl = .5 * rausch(N, N, 60, 60) + .3 * rausch(N, N, 170, 170) + .2 * rausch(N, N, 9, 9)
for zeile in range(8):
    for s in range(4):
        ton = np.array([.60, .575, .535]) * (.88 + .22 * Z.random()); y0 = zeile * 64; x0 = s * 128 + (64 if zeile % 2 else 0)
        for i in range(128):
            xs = (x0 + i) % N; k = min(i, 127 - i); sp = np.minimum(np.arange(64), 63 - np.arange(64)); kante = np.where((sp < 2) | (k < 2), .55, np.where((sp < 4) | (k < 4), .92, 1.))
            im[y0:y0 + 64, xs] = ton * (kante * (.78 + .44 * fl[y0:y0 + 64, xs]))[:, None]
sichern("b-stein", im)
# Kueche: helle Fliesen 0,5 m
im = np.zeros((N, N, 3)); a = np.arange(N) % 64; k = np.minimum(a, 63 - a); f = np.where(k < 1, .66, np.where(k < 3, .95, 1.)); netz = np.minimum(f[:, None], f[None])
ton = .90 + .08 * np.repeat(np.repeat(Z.random((8, 8)), 64, 0), 64, 1)
im[:] = np.array([.80, .82, .815]); im *= (netz * ton * (.95 + .08 * rausch(N, N, 5, 5)))[..., None]; sichern("b-fliese", im)
# Strasse und Gehweg
g = .5 * rausch(N, N, 250, 250) + .3 * rausch(N, N, 120, 120) + .2 * rausch(N, N, 6, 6)
sichern("b-asphalt", np.array([.235, .238, .25])[None, None] * (.72 + .56 * g)[..., None])
im = np.zeros((N, N, 3)); a = np.arange(N)
for z in range(16):
    for s in range(16):
        ton = np.array([.50, .485, .465]) * (.86 + .26 * Z.random()); y0, x0 = z * 32, s * 32 + (16 if z % 2 else 0)
        for i in range(32):
            xs = (x0 + i) % N; k = min(i, 31 - i); sp = np.minimum(np.arange(32), 31 - np.arange(32)); im[y0:y0 + 32, xs] = ton * (np.where((sp < 1) | (k < 1), .55, 1.) * (.82 + .36 * g[y0:y0 + 32, xs]))[:, None]
sichern("b-pflaster", im)
# Thekenplatte: dunkler Stein mit feinen Adern
w = rausch(N, N, 7, 7) * 1.6 + rausch(N, N, 18, 18) * .7 + rausch(N, N, 50, 50) * .25; ader = np.exp(-((np.abs((w * 2.3) % 1 - .5)) / .018) ** 2)
sichern("b-platte", np.array([.125, .13, .14])[None, None] * (.85 + .4 * rausch(N, N, 30, 30))[..., None] + ader[..., None] * np.array([.34, .31, .26]) * rausch(N, N, 6, 6)[..., None])
print(os.popen(f"ls -la {ZIEL} | awk '{{s+=$5}} END {{print s/1024 \" KB\", NR}}'").read())
