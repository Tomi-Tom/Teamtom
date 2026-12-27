"""Direction B : le parquet du gymnase, vu du dessus, en plein jour. Dedans, c'est dans le cerceau."""
from commun import *


def sol():
    bloc((-14, -10, -0.3), (14, 10, 0), bois('parquet', '#d6a56c', '#b07a45', 'x', 0.3, (5.2, 0.46), 0.7), 0)


def peinture(nom, couleur, fond=0.86):
    """De la peinture de terrain : on devine le bois dessous, et elle s'use."""
    x = M(nom)
    c = x.mele(x.rampe(x.bruit(2.2, 9, (0.35, 9, 9)), 0.3, 0.75), tuple(v * fond for v in rgb(couleur)[:3]) + (1,), rgb(couleur))
    x.l(c, x.b.inputs['Base Color'])
    x.b.inputs['Roughness'].default_value = 0.34
    x.b.inputs['Coat Weight'].default_value = 0.6
    x.b.inputs['Coat Roughness'].default_value = 0.14
    use = x.rampe(x.bruit(3.4, 8, (0.5, 3, 1)), 0.24, 0.30)
    x.l(x.mele(1.0, use, (.97, .97, .97, 1), 'MULTIPLY'), x.b.inputs['Alpha'])
    return x.m


def bande(px0, py0, px1, py1, m, z=0.003):
    a, b = P(px0, py1), P(px1, py0)
    return bloc((a.x, a.y, 0.0005), (b.x, b.y, z), m, 0)


def disque(px, py, r, m, z=0.003, trou=0.0, arc=(0, math.tau)):
    c, n = P(px, py), 200
    me = bpy.data.meshes.new('d')
    vs, fs = [], []
    for i in range(n + 1):
        a = arc[0] + (arc[1] - arc[0]) * i / n
        for rr in (trou, r):
            vs.append((c.x + rr * math.cos(a), c.y + rr * math.sin(a), z))
    for i in range(n):
        fs.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    me.from_pydata(vs, [], fs)
    o = bpy.data.objects.new('d', me)
    bpy.context.scene.collection.objects.link(o)
    return pose(o, m)


def cerceau(px, py, r, couleur, e=0.105):
    c = P(px, py)
    tore((c.x, c.y, e), r, e, simple('cerceau', couleur, 0.22, vernis=0.6))


def soleil(cx, cy, force=2.1, larg=10, haut=7.5, d=(0.62, -0.50, -0.78)):
    """Le soleil passe par une grande fenêtre à petits bois. Un projecteur très loin,
    dont l'image est la fenêtre : rien ne masque la lumière du ciel."""
    d, loin = Vector(d).normalized(), 45
    o = lampe('SPOT', Vector((cx, cy, 0)) - d * loin, (cx, cy, 0), '#fff0d0', force * 39.5 * loin * loin, 0.07)
    l = o.data
    l.spot_size, l.spot_blend = 0.6, 0
    l.use_nodes = True
    t = l.node_tree
    em = next(n for n in t.nodes if n.type == 'EMISSION')
    def calc(op, a, b=None):
        n = t.nodes.new('ShaderNodeMath')
        n.operation = op
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if hasattr(v, 'links'):
                t.links.new(v, n.inputs[i])
            else:
                n.inputs[i].default_value = v
        return n.outputs[0]
    def doux(v, a, b):
        n = t.nodes.new('ShaderNodeMapRange')
        n.interpolation_type = 'SMOOTHSTEP'
        t.links.new(v, n.inputs[0])
        n.inputs[1].default_value, n.inputs[2].default_value = a, b
        return n.outputs[0]
    co, sep = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeSeparateXYZ')
    t.links.new(co.outputs['Normal'], sep.inputs[0])
    masque = None
    for axe, taille, pas in ((0, larg, larg / 4), (1, haut, haut / 2)):
        v = calc('MULTIPLY', calc('DIVIDE', sep.outputs[axe], sep.outputs[2]), loin)
        bord = calc('SUBTRACT', 1.0, doux(calc('ABSOLUTE', v), taille / 2 - .12, taille / 2 + .12))
        barre = doux(calc('PINGPONG', v, pas / 2), 0.05, 0.20)
        for x in (bord, barre):
            masque = x if masque is None else calc('MULTIPLY', masque, x)
    t.links.new(masque, em.inputs['Strength'])


def ciel(force=1.15):
    monde('#f1eee6', force)
    lampe('AREA', (-9, 9, 14), (0, 0, 0), '#eef5fa', 700, 8, 5)


def etiqueteuse(px0, py0, px1, py1, touche, molette, bout, y=813, larg=0.92):
    """Posée à plat : le corps, la molette des lettres, la touche, et le ruban qui en sort."""
    creme = simple('creme', '#f0e7d2', 0.36, vernis=0.3, grain=0.08, g_ech=90)
    noir = simple('noir', '#1b1f22', 0.5, vernis=0.2)
    plaque(px0, py0, px1, py1, 0, 0.62, creme, 0.26, 8)
    plaque(px0 - 16, y - 58, px0 + 30, y + 58, 0, 0.34, noir, 0.06, 4)
    t0, u0, t1, u1 = touche
    plaque(t0 - 6, u0 - 6, t1 + 6, u1 + 6, 0.4, 0.635, noir, 0.09, 5)
    plaque(t0, u0, t1, u1, 0.5, 0.80, simple('touche', '#ffcb35', 0.3, vernis=0.4), 0.10, 6)
    mx, my, r = molette
    c = P(mx, my, 0.8)
    cylindre((c.x, c.y, 0.66), r, 0.34, noir, 'z', 0.05)
    for i in range(36):
        a = i / 36 * math.tau
        cylindre((c.x + r * math.cos(a), c.y + r * math.sin(a), 0.66), 0.035, 0.30, noir, 'z', 0.01, 12)
    cylindre((c.x, c.y, 0.80), r * 0.52, 0.12, creme, 'z', 0.04)
    # Le ruban : plat sous les lettres, le bout coupé rebique.
    a, b, yy = P(px0 + 10, y).x, P(bout, y).x, P(0, y).y
    pts = []
    for i in range(60):
        t = i / 59
        leve = 0.42 * max(0, (t - 0.86) / 0.14) ** 2
        pts.append(((a + (b - a) * t + leve * .25, yy, 0.03 + leve), (0, 1, 0), larg))
    ruban(pts, simple('ruban', '#15181b', 0.33, vernis=0.15, grain=0.02, g_ech=12), 0.02, simple('tranche', '#cfc9ba', 0.5))
