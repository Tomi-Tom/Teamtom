from casiers import *
debut(14, 0.15)
monde('#7fb0c6', 0.24)
m = matieres()
couloir(m, 656)
cavite(470, 62, 930, 650, m, 2.0, 566)
porte(470, 1, 4.6, 62, 650, 134, m['bleu'], m, poignee=False)
porte(1400, -1, 4.32, 62, 650, 0, m['jaune'], m, py=2.7)
rangee(m, 1408, 62, 1800, 650, 200, [])
rangee(m, -340, 62, 460, 650, 200, [])
plaque(934, 62, 964, 650, -0.4, -0.02, m['nuit'], 0.02)
b = P(850, 566, -1.0)
ballon((P(858, 600, -0.9).x, P(720, 650).y + 0.36, -0.9), 0.36)
for i, (c, l) in enumerate((('#b23a2c', 1.75), ('#e8dcc0', 1.6), ('#2f6f86', 1.7))):
    y = P(720, 650).y + i * 0.17
    bloc((P(500, 0, -1).x + i * .05, y, -1.7), (P(500, 0, -1).x + l + i * .03, y + 0.16, -0.55), simple('livre', c, 0.6), 0.02)
machine(m, 306, 772, 1092, 886, 3.0, (336, 796, 846, 868), (876, 794, 1066, 862))
# Lumières : la cavité d'abord, puis juste de quoi lire le reste.
lampe('AREA', (-2.0, 0.6, 2.6), (-6, 0.2, 1.6), '#ffe0b4', 95, 1.2, 4)
lampe('AREA', (5.5, 5.5, 6), (4.4, 0.5, 0), '#fff0d6', 300, 3, 2)
lampe('AREA', (0, 1.5, 9.5), (0, -3.6, 2.5), '#fff3e0', 480, 5, 1.2)
fin()
