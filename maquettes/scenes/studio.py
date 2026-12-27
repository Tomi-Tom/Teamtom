"""Direction C : la nature morte. Deux papiers de couleur, un rouleau de ruban géant, un soleil dur."""
from commun import *

BLEU, JAUNE = '#4596c2', '#fcc81a'


def papier(nom, couleur):
    x = M(nom)
    x.b.inputs['Base Color'].default_value = rgb(couleur)
    x.b.inputs['Roughness'].default_value = 0.85
    x.bosse(x.bruit(26, 6), 0.10, 0.01)
    return x.m


def plastique(nom, couleur):
    return simple(nom, couleur, 0.34, vernis=0.22, grain=0.03, g_ech=14)


def feuille(px0, px1, couleur, z=0.07, bord=1.0):
    """Une grande feuille posée dessus, dont le bord gauche rebique."""
    pts = []
    x0, x1 = P(px0, 0).x, P(px1, 0).x
    for i in range(60):
        t = i / 59
        x = x0 + (x1 - x0) * t
        leve = bord * 0.34 * max(0, 1 - t * 6) ** 2
        pts.append(((x + leve * .3, 0, z + leve), (0, 1, 0), 24))
    ruban(pts, papier('feuille', couleur), 0.02)


def rouleau(cx, cy, r0, r1, tours, larg, m, suite, sens=-1, haut=0.0):
    """Un rouleau posé sur la tranche, dont le bout se couche en vrillant. sens -1 : sort par le haut."""
    c = P(cx, cy)
    pts, n = [], int(tours * 90)
    for i in range(n + 1):
        t = i / n
        a = sens * (math.tau * tours * (t - 1)) - sens * math.pi / 2
        r = r0 + (r1 - r0) * t
        pts.append(((c.x + r * math.cos(a), c.y + r * math.sin(a), larg / 2 + .02), (0, 0, 1), larg))
    bout = pts[-1][0]
    x0, x1, xf = bout[0], P(suite[0], 0).x, P(suite[1], 0).x
    for i in range(1, 71):
        t = i / 70
        s = t * t * (3 - 2 * t)
        a = s * math.pi / 2
        pts.append(((x0 + (x1 - x0) * t, bout[1], (larg / 2) * math.cos(a) + .02 + .02 * s + haut * s), (0, math.sin(a), math.cos(a)), larg))
    for i in range(1, 41):
        t = i / 40
        leve = 0.30 * max(0, (t - 0.88) / 0.12) ** 2
        pts.append(((x1 + (xf - x1) * t, bout[1], .04 + haut + leve), (0, 1, 0), larg))
    return ruban(pts, m, 0.022, simple('tranche', '#e6e0d0', 0.5))


def eclairage(force=4.4):
    monde('#dbe7f5', 0.62)
    d = Vector((0.72, -0.52, -0.62)).normalized()
    lampe('SUN', (0, 0, 20), Vector((0, 0, 20)) + d, '#fff6e6', force, 0.012)
    lampe('AREA', (-5, 8, 9), (0, 0, 0), '#ffffff', 220, 9, 1.2, reflet=True)
