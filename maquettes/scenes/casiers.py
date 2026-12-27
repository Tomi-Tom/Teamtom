"""Direction A : le casier ouvert, le soir. Dedans, c'est dedans ; dehors, c'est sur la porte."""
from commun import *

BLEU, BLEU2 = '#6dabc6', '#558fa9'
JAUNE, JAUNE2 = '#f7c93e', '#e6b12a'


def matieres():
    return dict(
        bleu=tole('bleu', BLEU, BLEU2, 0.75), jaune=tole('jaune', JAUNE, JAUNE2, 0.8),
        nuit=tole('nuit', '#2a4a56', '#20404b', 0.5), fond=tole('fond', '#d8ab62', '#bd8a42', 0.3),
        noir=simple('noir', '#0c1418', 0.7), chrome=simple('chrome', '#c9ced0', 0.22, 1.0),
        creme=simple('creme', '#e9dfc8', 0.42, vernis=0.15, grain=0.12, g_ech=90),
        gomme=simple('gomme', '#1b1f22', 0.6, grain=0.1), banc=bois('banc', '#7a4a28', '#47270f'),
        or_=simple('or', '#f3bd2c', 0.35, vernis=0.3, grain=0.05),
    )


def cavite(x0, y0, x1, y1, m, prof=2.0, tablette=None, feu=1.0):
    a, b = P(x0, y1), P(x1, y0)
    e = 0.07
    bloc((a.x - e, a.y - e, -prof - e), (b.x + e, b.y + e, -prof), m['fond'], 0.0)
    bloc((a.x - e, a.y - e, -prof), (a.x, b.y + e, 0), m['fond'], 0.012)
    bloc((b.x, a.y - e, -prof), (b.x + e, b.y + e, 0), m['fond'], 0.012)
    bloc((a.x - e, b.y, -prof), (b.x + e, b.y + e, 0), m['fond'], 0.012)
    bloc((a.x - e, a.y - e, -prof), (b.x + e, a.y, 0), m['fond'], 0.012)
    if tablette:
        t = P(720, tablette).y
        bloc((a.x, t - 0.06, -prof), (b.x, t, -0.12), m['fond'], 0.015)
    # Le néon, glissé derrière le linteau : on voit sa lumière, pas le tube.
    lampe('AREA', ((a.x + b.x) / 2, b.y - 0.08, -0.35), ((a.x + b.x) / 2, a.y, -1.5), '#ffe0ae', 105 * feu, (b.x - a.x) * 0.85, 0.25)
    lampe('AREA', ((a.x + b.x) / 2, (a.y + b.y) / 2, 0.9), ((a.x + b.x) / 2, (a.y + b.y) / 2, -2), '#ffe9c8', 30 * feu, (b.x - a.x) * 0.7, 2.5)


def pivot(px, angle):
    e = bpy.data.objects.new('pivot', None)
    bpy.context.scene.collection.objects.link(e)
    e.location = P(px, 450)
    e.rotation_euler = (0, math.radians(angle), 0)
    return e


def ouies(cx, y, larg, m, corps, n=4, parent=None, z=0.0, s=1):
    for i in range(n):
        yy = y - i * 0.15
        bloc((cx - larg / 2, yy - 0.03, z - 0.02 * s), (cx + larg / 2, yy + 0.028, z + 0.006 * s), m['noir'], 0.012, parent=parent)
        bloc((cx - larg / 2 - 0.02, yy + 0.02, z - 0.01), (cx + larg / 2 + 0.02, yy + 0.062, z + 0.05 * s), corps, 0.02, parent=parent)


def porte(px, sens, larg, y0, y1, angle, corps, m, poignee=True, py=0.52):
    """sens = 1 : charnière à gauche. angle en degrés, 0 = fermée."""
    p = pivot(px, -angle * sens)
    h, b = P(720, y0).y, P(720, y1).y
    X = lambda u0, u1: (min(u0 * sens, u1 * sens), max(u0 * sens, u1 * sens))
    x0, x1 = X(0.02, larg - 0.02)
    bloc((x0, b + 0.02, -0.07), (x1, h - 0.02, 0), corps, 0.025, parent=p)
    # Le rebord plié, côté intérieur.
    for u0, u1, v0, v1 in ((0.03, 0.14, b + .03, h - .03), (larg - 0.14, larg - 0.03, b + .03, h - .03)):
        a0, a1 = X(u0, u1)
        bloc((a0, v0, -0.17), (a1, v1, -0.06), corps, 0.025, parent=p)
    for v0, v1 in ((b + 0.03, b + 0.14), (h - 0.14, h - 0.03)):
        bloc((x0 + 0.02, v0, -0.17), (x1 - 0.02, v1, -0.06), corps, 0.025, parent=p)
    cx = larg / 2 * sens
    ouies(cx, h - 0.32, larg * 0.42, m, corps, 3, p)
    ouies(cx, h - 0.32, larg * 0.42, m, corps, 3, p, z=-0.07, s=-1)
    if poignee:
        c = (larg - 0.33) * sens
        bloc((c - .15, h - py - .5, -.01), (c + .15, h - py, .035), m['chrome'], 0.03, parent=p)
        bloc((c - .09, h - py - .43, .0), (c + .09, h - py - .07, .042), m['noir'], 0.02, parent=p)
        bloc((c - .07, h - py - .28, .02), (c + .07, h - py - .10, .11), m['chrome'], 0.03, parent=p)
    for v in (h - 0.75, b + 0.75):
        o = cylindre((0, v, 0.0), 0.055, 0.42, corps, 'y')
        o.parent = p
    return p


def rangee(m, x0, y0, x1, y1, pas, sauf):
    """Les autres casiers du couloir, dans l'ombre."""
    x = x0
    while x < x1:
        if not any(a < x + pas and x < b for a, b in sauf):
            plaque(x + 4, y0, x + pas - 4, y1, -0.09, 0, m['nuit'], 0.03)
            c = P(x + pas / 2, y0)
            ouies(c.x, c.y - 0.35, pas / 100 * .45, m, m['nuit'], 3)
        x += pas


def machine(m, x0, y0, x1, y1, z, fente, touche):
    """L'étiqueteuse : un bloc de plastique, une fente, une grosse touche."""
    plaque(x0, y0, x1, y1, z - 1.3, z, m['creme'], 0.16, 6)
    plaque(x0 + 14, y1 - 6, x0 + 90, y1 + 7, z - 1.0, z - .2, m['gomme'], 0.03)
    plaque(x1 - 90, y1 - 6, x1 - 14, y1 + 7, z - 1.0, z - .2, m['gomme'], 0.03)
    f0, g0, f1, g1 = fente
    plaque(f0 - 9, g0 - 9, f1 + 9, g1 + 9, z - .2, z + .025, m['gomme'], 0.05, 4)
    t0, u0, t1, u1 = touche
    plaque(t0 - 7, u0 - 5, t1 + 7, u1 + 7, z - .2, z + .02, m['gomme'], 0.08, 4)
    plaque(t0, u0, t1, u1, z - .1, z + .17, m['or_'], 0.09, 6)
    # La molette dépasse sur le côté : on la reconnaît, elle ne prend pas la place.
    c = P(x1 + 6, (y0 + y1) / 2, z - .6)
    cylindre(c, 0.42, 0.30, m['gomme'], 'x', 0.05)
    for i in range(30):
        a = i / 30 * math.tau
        bloc((c.x - .13, c.y + math.cos(a) * .42 - .02, c.z + math.sin(a) * .42 - .02),
             (c.x + .13, c.y + math.cos(a) * .42 + .02, c.z + math.sin(a) * .42 + .02), m['gomme'], 0.008)


def couloir(m, bas):
    """Le mur, le socle et le banc."""
    bloc((-14, -8, -2.4), (14, 9, -2.2), m['nuit'], 0)
    plaque(-300, -120, 1740, 34, -0.6, 0.12, m['nuit'], 0.04)
    y = P(720, bas).y
    bloc((-14, y - 3, -0.8), (14, y, -0.05), m['nuit'], 0.04)
    bloc((-14, y - 1.6, -0.06), (14, y - 1.25, 0.25), m['noir'], 0.03)
    b = P(720, 806, 0.5).y
    bloc((-14, b - 0.4, 0.5), (14, b, 6.0), m['banc'], 0.05)
