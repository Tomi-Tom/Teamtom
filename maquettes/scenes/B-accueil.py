from gymnase import *
debut(30, 0.0)
ciel()
sol()
blanc, bleu, jaune = peinture('blanc', '#f4efe2'), peinture('bleu', '#3f83a3'), peinture('jaune', '#efb92b')
encre = peinture('encre', '#14242c', 0.8)
disque(720, 300, 3.05, bleu, 0.002, 0, (math.pi / 2, math.pi * 1.5))
disque(720, 300, 3.05, jaune, 0.002, 0, (-math.pi / 2, math.pi / 2))
disque(720, 300, 3.13, blanc, 0.003, 3.05)
bande(-50, 712, 1500, 722, blanc)
bande(715, -50, 725, 712, blanc, 0.0025)
# Le logo peint au sol, et le ballon à la place du O.
F = 'polices/varsity.ttf'
for ch, x in zip('TEAM', (196, 330, 466, 622)):
    texte(ch, F, 3.9, P(x, 300) + Vector((0, 0, .004)), blanc)
for ch, x in zip('TM', (812, 1130)):
    texte(ch, F, 3.9, P(x, 300) + Vector((0, 0, .004)), encre)
ballon(P(958, 300, 0) + Vector((0, 0, 1.0)), 1.0, (0.35, 0.25, 0.1))
soleil(-0.5, 0.9, larg=12)
fin()
