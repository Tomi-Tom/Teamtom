from gymnase import *
debut(30, 0.0)
ciel()
sol()
blanc, bleu, jaune = peinture('blanc', '#f4efe2'), peinture('bleu', '#3f83a3'), peinture('jaune', '#efb92b')
encre = peinture('encre', '#14242c', 0.8)
bande(-50, -50, 720, 716, bleu, 0.002)
bande(720, -50, 1500, 716, jaune, 0.002)
disque(720, 356, 3.30, blanc, 0.003, 3.21)
bande(-50, 712, 1500, 722, blanc)
bande(715, -50, 725, 712, blanc, 0.0025)
# Le logo peint au sol, et le ballon à la place du O.
F = 'polices/varsity.ttf'
for ch, x in zip('TEAM', (154, 296, 446, 612)):
    texte(ch, F, 4.6, P(x, 250) + Vector((0, 0, .004)), blanc)
for ch, x in zip('TM', (824, 1210)):
    texte(ch, F, 4.6, P(x, 250) + Vector((0, 0, .004)), encre)
ballon(P(1003, 250, 0) + Vector((0, 0, 1.14)), 1.14, (0.35, 0.25, 0.1))
soleil(-0.5, 0.9, larg=12)
fin()
