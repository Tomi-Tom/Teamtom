from studio import *
debut(22, -0.05)
eclairage()
bloc((-14, -10, -0.3), (14, 10, 0), papier('jaune', JAUNE), 0)
feuille(724, 1700, BLEU)
F = 'polices/ruban.ttf'
blanc = simple('blanc', '#fbfaf4', 0.35, vernis=0.2)


def lettrage(mot, x0, x1, y, larg, coul, taille, pas, xt, tourne, boucle):
    """Un mot gaufré sur une bande géante dont un bout s'enroule."""
    m = plastique(mot, coul)
    e = bpy.data.objects.new(mot, None)
    bpy.context.scene.collection.objects.link(e)
    e.location, e.rotation_euler = P((x0 + x1) / 2, y), (0, 0, math.radians(tourne))
    a, b = -(x1 - x0) / 200, (x1 - x0) / 200
    plat = [((a + (b - a) * i / 20, 0, .11), (0, 1, 0), larg) for i in range(21)]
    r, tour = 0.62, []
    for i in range(1, 80):
        t = i / 79 * math.tau * 1.15
        rr = r * (1 - 0.35 * i / 79)
        tour.append((rr * math.sin(t), rr * (1 - math.cos(t)) + (r - rr) * 0.9))
    if boucle == 'g':
        pts = [((a - dx, 0, .11 + dz), (0, 1, 0), larg) for dx, dz in reversed(tour)] + plat
    else:
        pts = plat + [((b + dx, 0, .11 + dz), (0, 1, 0), larg) for dx, dz in tour]
    ruban(pts, m, 0.03).parent = e
    for i, ch in enumerate(mot):
        texte(ch, F, taille, ((xt - (x0 + x1) / 2) / 100 + i * pas, -0.06, .14), blanc, 0.05, 0.035).parent = e


lettrage('TEAM', 96, 800, 206, 2.5, '#1f78a6', 2.35, 1.58, 214, 2.2, 'g')
lettrage('TOM', 742, 1330, 392, 2.5, '#e9a400', 2.35, 1.58, 868, -1.6, 'd')
fin()
