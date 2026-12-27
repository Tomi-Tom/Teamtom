/** Nettoyer ce qu'on tape, et reconnaître deux écritures du même nom. */

export const NOM_MAX = 16;
export const PERSONNAGE_MAX = 36;
export const REGLE_MAX = 90;
/** Une team écrite à la main : elle doit tenir sur la fiche du casier. */
export const TEAM_MAX = 60;

const INVISIBLES = /[\p{Cc}\p{Cf}\u2028\u2029]/gu;

/** Espaces réduits, caractères invisibles ôtés, longueur bornée. */
export function nettoyer(texte: string, max: number): string {
  const propre = texte.normalize('NFC').replace(/\s+/g, ' ').replace(INVISIBLES, '').trim();
  return [...propre].slice(0, max).join('').trim();
}

/** « Dark Vador », « dark  vador » et « DARK-VADOR » ont la même clé. */
export function cle(texte: string): string {
  const plat = texte
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[^\p{L}\p{N}]+/gu, '');
  return plat || texte.trim().toLowerCase();
}

/** « ceux qui ont une cape » et « ont une cape » finissent pareil après « qui… ». */
export const sansQui = (t: string): string => t.trim().replace(/^((tous |toutes )?(les |des )?(personnages |ceux |celles )?)qui(\s+|$)/i, '');
