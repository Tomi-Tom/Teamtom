"""Le couloir, le soir. Dedans, c'est dedans ; dehors, c'est collé sur la porte.
Mesures en pixels d'une scène de 1440 sur 900 : les mêmes que dans `bureau.css`, à cent près."""
from outils import *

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
        rouge=simple('rouge', '#c93029', 0.35, vernis=0.3, grain=0.05), vert=simple('vert', '#17834a', 0.35, vernis=0.3, grain=0.05),
    )


def cavite(x0, y0, x1, y1, m, prof=2.0, tablette=None, feu=1.0):
    a, b = P(x0, y1), P(x1, y0)
    e = 0.07
    bloc((a.x - e, a.y - e, -prof - e), (b.x + e, b.y + e, -prof), m['fond'], 0.0)
    bloc((a.x - e, a.y, -prof), (a.x, b.y, -.004), m['fond'], 0.012)
    bloc((b.x, a.y, -prof), (b.x + e, b.y, -.004), m['fond'], 0.012)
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


def etabli(m):
    """Le banc de bois, au premier plan."""
    b = P(720, 806, 0.5).y
    bloc((-14, b - 0.4, 0.5), (14, b, 6.0), m['banc'], 0.05)


def machine(m, x0, x1, fentes, touches):
    """L'étiqueteuse : un bloc de plastique, des fentes, de grosses touches."""
    y0, y1, z = 772, 886, 3.0
    plaque(x0, y0, x1, y1, z - 1.3, z, m['creme'], 0.16, 6)
    for a in (x0 + 14, x1 - 90):
        plaque(a, y1 - 6, a + 76, y1 + 7, z - 1.0, z - .2, m['gomme'], 0.03)
    for f0, f1 in fentes:
        plaque(f0 - 9, 787, f1 + 9, 877, z - .2, z + .025, m['gomme'], 0.05, 4)
    for t0, t1, couleur in touches:
        plaque(t0 - 7, 789, t1 + 7, 869, z - .2, z + .02, m['gomme'], 0.08, 4)
        plaque(t0, 794, t1, 862, z - .1, z + .17, m[couleur], 0.09, 6)
    # La molette dépasse sur le côté : on la reconnaît, elle ne prend pas la place.
    c = P(x1 + 6, (y0 + y1) / 2, z - .6)
    cylindre(c, 0.42, 0.30, m['gomme'], 'x', 0.05)
    for i in range(30):
        a = i / 30 * math.tau
        bloc((c.x - .13, c.y + math.cos(a) * .42 - .02, c.z + math.sin(a) * .42 - .02),
             (c.x + .13, c.y + math.cos(a) * .42 + .02, c.z + math.sin(a) * .42 + .02), m['gomme'], 0.008)


def couloir(m, bas):
    """Le mur et le socle."""
    bloc((-18, -10, -2.4), (18, 11, -2.2), m['nuit'], 0)
    plaque(-700, -300, 2140, 34, -0.6, 0.12, m['nuit'], 0.04)
    y = P(720, bas).y
    bloc((-18, y - 3, -0.8), (18, y, -0.05), m['nuit'], 0.04)
    bloc((-18, y - 1.6, -0.06), (18, y - 1.25, 0.25), m['noir'], 0.03)


def livres(x, sol, l, h, prof):
    for i, (c, d) in enumerate((('#b23a2c', .05), ('#e8dcc0', -.1), ('#2f6f86', 0))):
        x0, y = P(x, 0, -1).x + i * .05, P(720, sol).y + i * h
        bloc((x0, y, -prof), (x0 + l + d, y + h - .01, -.5), simple('livre', c, 0.6), 0.02)


def eclairage(bas=480):
    lampe('AREA', (0, 1.5, 9.5), (0, -3.6, 2.5), '#fff3e0', bas, 5, 1.2)


def table(devant, autre, ouvert):
    """Le casier en jeu au centre, sa porte à gauche ; l'autre, fermé, à droite."""
    debut(14, 0.15)
    monde('#7fb0c6', 0.24)
    m = matieres()
    couloir(m, 656)
    etabli(m)
    if ouvert:
        cavite(470, 62, 930, 650, m, 2.0, 566)
        porte(470, 1, 4.6, 62, 650, 134, m[devant], m, poignee=False)
        ballon((P(858, 600, -0.9).x, P(720, 650).y + 0.36, -0.9), 0.36)
        livres(500, 650, 1.7, .17, 1.7)
        lampe('AREA', (-2.0, 0.6, 2.6), (-6, 0.2, 1.6), '#ffe0b4', 95, 1.2, 4)
        rangee(m, -740, 62, 460, 650, 200, [])
    else:
        porte(470, 1, 4.6, 62, 650, 0, m[devant], m, py=2.7)
        rangee(m, -740, 62, 460, 650, 200, [])
        lampe('AREA', (-1.5, 5.5, 6), (-.2, 0.5, 0), '#fff0d6', 420, 3, 2)
    porte(1412, -1, 4.44, 62, 650, 0, m[autre], m, py=5.1)
    rangee(m, 1420, 62, 2100, 650, 200, [])
    plaque(934, 62, 964, 650, -0.4, -0.02, m['nuit'], 0.02)
    lampe('AREA', (5.5, 5.5, 6), (4.4, 0.5, 0), '#fff0d6', 300 if ouvert else 170, 3, 2)
    eclairage()
    fin()


def etabli_seul(x0, x1, fentes, touches):
    """L'étiqueteuse et le banc, détourés : ils passent devant le couloir."""
    debut(14, 0.15, (735, 1030))
    monde('#7fb0c6', 0.24)
    m = matieres()
    # Le mur n'est pas sur l'image, mais le bois et la machine le reflètent.
    couloir(m, 656)
    for o in bpy.context.scene.collection.objects:
        o.visible_camera = False
    etabli(m)
    machine(m, x0, x1, fentes, touches)
    eclairage()
    fin()
