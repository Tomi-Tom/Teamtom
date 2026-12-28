"""Tous les décors du grand écran : `blender -b -P scenes.py -- <nom> <dossier>`."""
from casiers import *


def accueil():
    debut(14, 0.15)
    monde('#7fb0c6', 0.26)
    m = matieres()
    couloir(m, 646)
    etabli(m)
    for x0, x1 in ((392, 706), (734, 1048)):
        cavite(x0, 190, x1, 640, m, 1.6, 556, feu=0.55)
    porte(392, 1, 3.14, 190, 640, 142, m['bleu'], m, poignee=False)
    porte(1048, -1, 3.14, 190, 640, 142, m['jaune'], m, poignee=False)
    plaque(709, 190, 731, 640, -0.4, 0.0, m['nuit'], 0.02)
    rangee(m, -820, 190, 380, 640, 200, [])
    rangee(m, 1060, 190, 2060, 640, 200, [])
    plaque(-700, 20, 2140, 184, -0.5, 0.0, m['nuit'], 0.04)
    ballon((P(620, 0, -.8).x, P(720, 640).y + 0.30, -0.8), 0.30)
    livres(860, 640, 1.45, .15, 1.4)
    lampe('AREA', (-2.0, 0.2, 2.6), (-6, 0.2, 1.2), '#ffe6c4', 85, 1.2, 4)
    lampe('AREA', (2.0, 0.2, 2.6), (6, 0.2, 1.2), '#ffe6c4', 85, 1.2, 4)
    lampe('AREA', (0, 5.5, 5), (0, 3.2, 0), '#d6ecf5', 150, 6, 1)
    eclairage()
    fin()


def classeur():
    """Vu d'en haut, posé sur le banc : le catalogue, les réglages et les règles s'y lisent."""
    debut(14, 0.0)
    monde('#cfe0e6', 0.35)
    bois_ = bois('table', '#8a5630', '#4d2b13', lames=(9, 1.9))
    bloc((-14, -9, -1.2), (14, 9, -.7), bois_, 0)
    toile, papier = simple('toile', '#2c6078', 0.62, grain=0.25, g_ech=120), simple('papier', '#fdf9ee', 0.85, grain=0.04, g_ech=25)
    chrome, trou = simple('chrome', '#d5dadc', 0.18, 1.0), simple('trou', '#3a3f42', 0.9)
    plaque(104, 22, 716, 880, -.7, -.52, toile, 0.05, 5)
    plaque(724, 22, 1336, 880, -.7, -.52, toile, 0.05, 5)
    plaque(700, 22, 740, 880, -.68, -.56, toile, 0.03)
    for i, c in enumerate(('#c93029', '#f3bd2c', '#17834a', '#2f7fa3')):
        plaque(1270, 92 + i * 118, 1322, 186 + i * 118, -.42 + i * .004, -.40 + i * .004, simple('onglet', c, 0.5), 0.02)
    for i in range(7):
        d = (i * 37 % 5) - 2
        z = -.5 + i * .055
        plaque(140 + d, 50 - d, 704 - i * 1.5, 852 + d, z, z + .05, papier, 0.008)
        plaque(736 + i * 1.5, 50 + d, 1300 - d, 852 - d, z, z + .05, papier, 0.008)
    for y in (188, 451, 714):
        for x in (686, 754):
            c = P(x, y, -.11)
            cylindre((c.x, c.y, -.125), .065, .05, trou, 'z', .0)
        c = P(720, y, -.1)
        tore((c.x, c.y, -.12), .345, .036, chrome).rotation_euler = (math.pi / 2, 0, 0)
    # Le crayon ne se voit que sur les écrans larges.
    crayon = cylindre((7.75, -.6, -.6), .1, 4.6, simple('crayon', '#f3bd2c', .4, vernis=.4), 'y', .01, 6)
    crayon.rotation_euler = (math.pi / 2, 0, .1)
    lampe('AREA', (-6, 7, 9), (1, 0, 0), '#fff2dc', 1000, 3, 3)
    lampe('AREA', (4, 0, 13), (2, 0, 0), '#fff6ea', 1150, 9, 9)
    fin()


{
    'accueil': accueil,
    'classeur': classeur,
    'bleu': lambda: table('bleu', 'jaune', True),
    'jaune': lambda: table('jaune', 'bleu', True),
    'bleu-ferme': lambda: table('bleu', 'jaune', False),
    'jaune-ferme': lambda: table('jaune', 'bleu', False),
    # Un panneau et une grande touche ; un long champ et sa touche ; rouge, l'étiquette, vert.
    'etabli-deux': lambda: etabli_seul(340, 1100, [(368, 656)], [(688, 1072, 'or_')]),
    'etabli-champ': lambda: etabli_seul(240, 1160, [(270, 898)], [(926, 1132, 'or_')]),
    'etabli-choix': lambda: etabli_seul(240, 1160, [(492, 908)], [(268, 464, 'rouge'), (936, 1132, 'vert')]),
}[NOM]()
