"""Les outils des décors. Un repère unique : 1 unité = 100 pixels sur le plan z = 0,
caméra dans l'axe à la distance D. La page HTML pose ses textes avec `perspective: D*100px`,
elle tombe donc pile sur le décor, sans aucun calcul."""
import math, os, random, sys
import bpy, bmesh
from mathutils import Vector, Matrix

random.seed(14)
NOM, SORTIE = sys.argv[sys.argv.index('--') + 1:][:2]
ECH = float(os.environ.get('ECHELLE', '1'))
D = 14.0


def debut(distance, expo=0.0):
    global D
    D = distance
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = int(os.environ.get('PASSES', '110'))
    s.cycles.use_adaptive_sampling = True
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 8
    s.render.resolution_x, s.render.resolution_y = int(1440 * ECH), int(900 * ECH)
    s.view_settings.view_transform = 'Khronos PBR Neutral'
    s.view_settings.exposure = expo
    c = bpy.data.cameras.new('cam')
    c.sensor_width, c.lens = 36, 36 * D / 14.4
    c.clip_end = 200
    o = bpy.data.objects.new('cam', c)
    o.location = (0, 0, D)
    s.collection.objects.link(o)
    s.camera = o
    s.world = bpy.data.worlds.new('m')
    s.world.use_nodes = True
    return s


def monde(couleur, force):
    n = bpy.context.scene.world.node_tree.nodes['Background']
    n.inputs[0].default_value, n.inputs[1].default_value = rgb(couleur), force


def fin():
    s = bpy.context.scene
    s.render.image_settings.file_format = 'PNG'
    s.render.filepath = os.path.join(SORTIE, NOM + '.png')
    bpy.ops.render.render(write_still=True)


def P(px, py, z=0.0):
    k = (D - z) / D
    return Vector(((px - 720) / 100 * k, (450 - py) / 100 * k, z))


def rgb(h):
    h = h.lstrip('#')
    f = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)


# ---------- matières ----------
class M:
    """Une matière et son arbre, avec de quoi brancher court."""

    def __init__(self, nom):
        self.m = bpy.data.materials.new(nom)
        self.m.use_nodes = True
        self.t = self.m.node_tree
        self.b = self.t.nodes['Principled BSDF']

    def n(self, genre, **kv):
        x = self.t.nodes.new('ShaderNode' + genre)
        for k, v in kv.items():
            setattr(x, k, v)
        return x

    def l(self, a, b):
        self.t.links.new(a, b)

    def bruit(self, echelle, detail=4, etire=(1, 1, 1)):
        c, mp, t = self.n('TexCoord'), self.n('Mapping'), self.n('TexNoise')
        mp.inputs['Scale'].default_value = etire
        t.inputs['Scale'].default_value, t.inputs['Detail'].default_value = echelle, detail
        self.l(c.outputs['Object'], mp.inputs[0])
        self.l(mp.outputs[0], t.inputs['Vector'])
        return t.outputs['Fac']

    def rampe(self, src, a, b, ca=(0, 0, 0, 1), cb=(1, 1, 1, 1)):
        r = self.n('ValToRGB')
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = a, b
        r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = ca, cb
        self.l(src, r.inputs[0])
        return r.outputs[0]

    def mele(self, fac, a, b, mode='MIX'):
        x = self.n('Mix', data_type='RGBA', blend_type=mode)
        for i, v in ((0, fac), (6, a), (7, b)):
            if hasattr(v, 'links'):
                self.l(v, x.inputs[i])
            else:
                x.inputs[i].default_value = v
        return x.outputs[2]

    def bosse(self, src, force, dist=0.02):
        x = self.n('Bump')
        x.inputs['Strength'].default_value, x.inputs['Distance'].default_value = force, dist
        self.l(src, x.inputs['Height'])
        self.l(x.outputs[0], self.b.inputs['Normal'])


def simple(nom, couleur, rug=0.4, metal=0.0, vernis=0.0, grain=0.0, g_ech=60):
    x = M(nom)
    x.b.inputs['Base Color'].default_value = rgb(couleur)
    x.b.inputs['Roughness'].default_value = rug
    x.b.inputs['Metallic'].default_value = metal
    x.b.inputs['Coat Weight'].default_value = vernis
    x.b.inputs['Coat Roughness'].default_value = 0.08
    if grain:
        x.bosse(x.bruit(g_ech, 3), grain)
    return x.m


def tole(nom, couleur, sombre, usure=0.5):
    """Tôle laquée : peau d'orange, couleur inégale, arêtes écaillées."""
    x = M(nom)
    base = x.mele(x.rampe(x.bruit(0.7, 5), 0.3, 0.75), rgb(sombre), rgb(couleur))
    bev, geo, dot = x.n('Bevel', samples=6), x.n('NewGeometry'), x.n('VectorMath', operation='DOT_PRODUCT')
    bev.inputs['Radius'].default_value = 0.05
    x.l(bev.outputs[0], dot.inputs[0])
    x.l(geo.outputs['Normal'], dot.inputs[1])
    arete = x.rampe(dot.outputs['Value'], 0.82, 0.97, (1, 1, 1, 1), (0, 0, 0, 1))
    taches = x.rampe(x.bruit(5.5, 6), 0.62 - 0.12 * usure, 0.64 - 0.12 * usure)
    masque = x.mele(1.0, arete, taches, 'MULTIPLY')
    x.l(x.mele(masque, base, rgb('#4a2a1c')), x.b.inputs['Base Color'])
    x.l(x.rampe(x.bruit(3, 4), 0.2, 0.8, (.3, .3, .3, 1), (.48, .48, .48, 1)), x.b.inputs['Roughness'])
    x.b.inputs['Coat Weight'].default_value = 0.25
    x.bosse(x.bruit(38, 2), 0.10, 0.01)
    return x.m


def bois(nom, clair, fonce, sens='x', rug=0.35, lames=None, vernis=0.4):
    x = M(nom)
    et = (0.35, 9, 9) if sens == 'x' else (9, 0.35, 9)
    veine = x.bruit(2.2, 9, et)
    c = x.mele(x.rampe(veine, 0.32, 0.7), rgb(fonce), rgb(clair))
    if lames:
        co, br = x.n('TexCoord'), x.n('TexBrick', offset=0.37, offset_frequency=3, squash_frequency=2)
        br.inputs['Color1'].default_value, br.inputs['Color2'].default_value = (.62, .55, .5, 1), (1, 1, 1, 1)
        br.inputs['Mortar'].default_value = (.12, .07, .04, 1)
        br.inputs['Scale'].default_value = 1
        br.inputs['Mortar Size'].default_value = 0.006
        br.inputs['Mortar Smooth'].default_value = 0.3
        br.inputs['Brick Width'].default_value, br.inputs['Row Height'].default_value = lames
        x.l(co.outputs['Object'], br.inputs['Vector'])
        c = x.mele(0.75, c, br.outputs['Color'], 'MULTIPLY')
    x.l(c, x.b.inputs['Base Color'])
    x.b.inputs['Roughness'].default_value = rug
    x.b.inputs['Coat Weight'].default_value = vernis
    x.b.inputs['Coat Roughness'].default_value = 0.12
    x.bosse(veine, 0.12, 0.01)
    return x.m


def lueur(nom, couleur, force):
    x = M(nom)
    x.b.inputs['Emission Color'].default_value = rgb(couleur)
    x.b.inputs['Emission Strength'].default_value = force
    return x.m


# ---------- volumes ----------
def pose(o, m, parent=None):
    if m:
        o.data.materials.append(m)
    if parent:
        o.parent = parent
    return o


def bloc(a, b, m, arrondi=0.02, seg=3, parent=None):
    """Une boîte entre deux coins, en unités."""
    a, b = Vector(a), Vector(b)
    me = bpy.data.meshes.new('b')
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    t = [abs(b[i] - a[i]) for i in range(3)]
    for v in bm.verts:
        v.co = Vector((v.co[i] * t[i] for i in range(3)))
    bm.to_mesh(me)
    bm.free()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new('b', me)
    bpy.context.scene.collection.objects.link(o)
    o.location = (a + b) / 2
    if arrondi:
        x = o.modifiers.new('r', 'BEVEL')
        x.width, x.segments, x.limit_method = min(arrondi, min(t) * 0.49), seg, 'NONE'
    o.modifiers.new('n', 'WEIGHTED_NORMAL').keep_sharp = False
    return pose(o, m, parent)


def plaque(px0, py0, px1, py1, z0, z1, m, arrondi=0.02, seg=3):
    """La même, donnée en pixels d'écran sur sa face avant."""
    a, b = P(px0, py1, z1), P(px1, py0, z1)
    return bloc((a.x, a.y, z0), (b.x, b.y, z1), m, arrondi, seg)


def cylindre(c, r, h, m, axe='z', arrondi=0.03, cotes=96):
    me = bpy.data.meshes.new('c')
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=cotes, radius1=r, radius2=r, depth=h)
    bm.to_mesh(me)
    bm.free()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new('c', me)
    bpy.context.scene.collection.objects.link(o)
    o.location = c
    o.rotation_euler = {'z': (0, 0, 0), 'x': (0, math.pi / 2, 0), 'y': (math.pi / 2, 0, 0)}[axe]
    x = o.modifiers.new('r', 'BEVEL')
    x.width, x.segments, x.limit_method, x.angle_limit = arrondi, 3, 'ANGLE', 0.8
    o.modifiers.new('n', 'WEIGHTED_NORMAL')
    return pose(o, m)


def tore(c, r, e, m):
    bpy.ops.mesh.primitive_torus_add(location=c, major_radius=r, minor_radius=e, major_segments=220, minor_segments=24)
    o = bpy.context.object
    bpy.ops.object.shade_smooth()
    return pose(o, m)


def ballon(c, r, tourne=(0.5, 0.3, 0.2)):
    """Un vrai ballon : icosaèdre tronqué, pentagones noirs, coutures creusées."""
    bm = bmesh.new()
    lay = bm.verts.layers.float.new('creux')
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)
    bmesh.ops.bevel(bm, geom=list(bm.verts), offset=33.333, offset_type='PERCENT', segments=1, affect='VERTICES', profile=0.5)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.01)
    for f in bm.faces:
        f.material_index = 1 if len(f.verts) == 5 else 0
    faces = list(bm.faces)
    bords = bmesh.ops.inset_individual(bm, faces=faces, thickness=0.016, depth=0)['faces']
    for f in bords:
        f.material_index = 2
    creux = {v for v in bm.verts if all(f.material_index == 2 for f in v.link_faces)}
    for v in creux:
        v[lay] = 1.0
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if f.material_index != 2])
    bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=7, use_grid_fill=True)
    for v in bm.verts:
        v.co = v.co.normalized() * r * (1 - 0.022 * v[lay])
    me = bpy.data.meshes.new('ballon')
    bm.to_mesh(me)
    bm.free()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new('ballon', me)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = c, tourne
    for n, coul in (('blanc', '#f2ede0'), ('noir', '#17191c'), ('couture', '#6d675a')):
        me.materials.append(simple('b-' + n, coul, 0.38, vernis=0.3, grain=0.08, g_ech=30))
    return o


def ruban(points, m, epais=0.018, tranche=None):
    """Une bande de plastique : [(centre, direction de la largeur, largeur)]."""
    me = bpy.data.meshes.new('ruban')
    vs = []
    for c, d, l in points:
        d = Vector(d).normalized() * l / 2
        vs += [Vector(c) - d, Vector(c) + d]
    me.from_pydata(vs, [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(points) - 1)])
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new('ruban', me)
    bpy.context.scene.collection.objects.link(o)
    s = o.modifiers.new('e', 'SOLIDIFY')
    s.thickness, s.offset = epais, 0
    if tranche:
        s.material_offset_rim = 1
        me.materials.append(m)
        me.materials.append(tranche)
        return o
    return pose(o, m)


def texte(mot, police, taille, c, m, relief=0.0, arrondi=0.0, tourne=0.0, ecart=1.0):
    cu = bpy.data.curves.new('t', 'FONT')
    cu.body, cu.font = mot, bpy.data.fonts.load(os.path.abspath(police), check_existing=True)
    cu.size, cu.extrude, cu.bevel_depth, cu.bevel_resolution = taille, relief, arrondi, 3
    cu.align_x, cu.align_y, cu.space_character = 'CENTER', 'CENTER', ecart
    o = bpy.data.objects.new('t', cu)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = c, (0, 0, tourne)
    return pose(o, m)


# ---------- lumières ----------
def lampe(genre, c, vers, couleur, force, taille=1.0, taille_y=None, vue=False, reflet=False):
    l = bpy.data.lights.new('l', genre)
    l.color, l.energy = rgb(couleur)[:3], force
    if genre == 'AREA':
        l.shape, l.size, l.size_y = 'RECTANGLE', taille, taille_y or taille
    elif genre == 'SUN':
        l.angle = taille
    else:
        l.shadow_soft_size = taille
    o = bpy.data.objects.new('l', l)
    bpy.context.scene.collection.objects.link(o)
    o.location = c
    o.rotation_euler = (Vector(vers) - Vector(c)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera, o.visible_glossy = vue, reflet
    return o
