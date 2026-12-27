/** Le catalogue, les réglages, et les teams choisies ou écrites. */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EDITION, FAMILLES, OPTIONS_DEFAUT, TEAMS, texteDe, trouverTeam } from '@teamtom/engine';

import { App } from '../App.js';
import { EnLigne } from '../en-ligne/EnLigne.js';
import { compter, ranger } from '../lib/catalogue.js';
import { lirePartie, lireReglages } from '../lib/memoire.js';
import { REGLAGES_DEFAUT, basculerFamille, particularites } from '../lib/reglages.js';
import { FauxWS, brancher } from './faux-salon.js';

const bouton = (nom: string | RegExp) => screen.getByRole('button', { name: nom });
const appuyer = (nom: string | RegExp) => fireEvent.click(bouton(nom));
const partie = () => {
  const p = lirePartie();
  if (!p) throw new Error('pas de partie');
  return p;
};
const page = () => (document.body.textContent ?? '').replace(/\u00a0/g, ' ');

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});

function commencer() {
  render(<App />);
  appuyer(/Un seul téléphone/);
  const [a, b] = screen.getAllByPlaceholderText('Prénom') as [HTMLElement, HTMLElement];
  fireEvent.change(a, { target: { value: 'Léa' } });
  fireEvent.change(b, { target: { value: 'Tom' } });
  appuyer('Distribuer les teams');
}
const poser = (options: object, niveau = 'tout') => {
  localStorage.setItem('teamtom.niveau', JSON.stringify(niveau));
  localStorage.setItem('teamtom.options', JSON.stringify(options));
};

describe('le catalogue', () => {
  const tout = { cherche: '', niveau: 'tout', famille: null } as const;

  it('range tout par famille, et trouve une team par son texte, sa famille ou un exemple', () => {
    const r = ranger(tout);
    expect(compter(r)).toBe(TEAMS.length);
    expect(r.map((x) => x.nom)).toEqual(Object.values(FAMILLES));
    const ids = (cherche: string) => ranger({ ...tout, cherche }).flatMap((x) => x.teams.map((t) => t.id));
    expect(ids('CHAPEAU')).toContain('portent-un-chapeau');
    expect(ids('zorro')).toContain('portent-un-chapeau');
    expect(ids('epee')).toContain('se-battent-avec-une-epee');
    expect(ids('zorro  chapeau').length).toBeLessThan(ids('zorro').length);
    expect(ids('xyzxyz')).toEqual([]);
  });

  it('s’en tient à ce qui peut sortir dans la partie', () => {
    const r = ranger({ ...tout, niveau: 'moyen' }, { niveau: 'moyen', sans: ['nom', 'tenue'], edition: 1, ecrites: false });
    const teams = r.flatMap((x) => x.teams);
    expect(teams.length).toBeGreaterThan(20);
    for (const t of teams) expect(t.difficulte === 'moyen' && t.edition === 1 && t.famille !== 'nom' && t.famille !== 'tenue').toBe(true);
  });

  it('s’ouvre depuis l’accueil, cherche et filtre', async () => {
    render(<App />);
    appuyer('Toutes les teams');
    const feuille = within(screen.getByRole('dialog', { name: 'Toutes les teams' }));
    expect(feuille.getByText(`${TEAMS.length} teams`)).toBeInTheDocument();
    fireEvent.change(feuille.getByRole('searchbox'), { target: { value: 'chapeau' } });
    expect(await feuille.findByText('qui portent un chapeau')).toBeInTheDocument();
    expect(feuille.queryByText('qui sont chauves')).toBeNull();
    fireEvent.click(feuille.getByRole('button', { name: 'Corsées' }));
    fireEvent.change(feuille.getByRole('searchbox'), { target: { value: 'portent un chapeau' } });
    expect(await feuille.findByText(/Aucune team comme ça/)).toBeInTheDocument();
  });

  it('en pleine partie, ne dit rien des deux secrets', () => {
    poser({ sans: ['nom'] }, 'moyen');
    commencer();
    for (const nom of ['Léa', 'Tom']) {
      fireEvent.pointerDown(bouton(`Maintenir pour ouvrir le casier de ${nom}`), { button: 0, isPrimary: true });
      fireEvent.pointerUp(window);
      appuyer('C’est retenu');
    }
    appuyer('Menu');
    appuyer('Toutes les teams');
    const feuille = screen.getByRole('dialog', { name: 'Toutes les teams' });
    // La liste est exactement celle qu'on obtient sans connaître la partie, seulement ses réglages.
    const attendues = ranger({ ...tout, niveau: 'moyen' }, { niveau: 'moyen', sans: ['nom'], edition: EDITION, ecrites: false }).flatMap((x) => x.teams.map((t) => `qui ${t.texte}`.replace(/\s/g, ' ')));
    expect([...feuille.querySelectorAll('li strong')].map((e) => (e.textContent ?? '').replace(/\s/g, ' '))).toEqual(attendues);
    // Et aucune ligne ne se distingue des autres.
    expect(new Set([...feuille.querySelectorAll('li')].map((e) => e.className)).size).toBe(1);
  });
});

describe('les réglages', () => {
  it('se choisissent à l’accueil, se résument et se retrouvent au retour', () => {
    render(<App />);
    appuyer('Corsées');
    appuyer('Réglages');
    const feuille = within(screen.getByRole('dialog', { name: 'Réglages' }));
    const dans = (groupe: string, nom: string) => fireEvent.click(within(feuille.getByRole('group', { name: groupe })).getByRole('button', { name: nom }));
    dans('Ta team', 'Une sur trois');
    dans('Pour gagner', '3');
    dans('Essais', '5');
    dans('Les familles de teams', 'Nom et lettres');
    appuyer('C’est réglé');
    expect(lireReglages()).toEqual({ niveau: 'corse', options: { ...OPTIONS_DEFAUT, donne: 'trois', manches: 3, essais: 5, sans: ['nom'] } });
    expect(page()).toContain('une team sur trois, premier à 3 manches, 5 essais, 12 familles');
    appuyer('Réglages');
    appuyer('Tout remettre comme avant');
    expect(lireReglages().options).toEqual(OPTIONS_DEFAUT);
  });

  it('la dernière famille cochée ne se décoche pas, et rien d’ordinaire ne s’annonce', () => {
    const cles = Object.keys(FAMILLES) as (keyof typeof FAMILLES)[];
    const une = cles.slice(1).reduce((o, f) => basculerFamille(o, f), OPTIONS_DEFAUT);
    expect(une.sans).toHaveLength(cles.length - 1);
    expect(basculerFamille(une, cles[0]!)).toEqual(une);
    expect(particularites(OPTIONS_DEFAUT)).toEqual([]);
    expect(particularites(une)).toEqual(['Apparence']);
  });

  it('une mémoire abîmée ou d’avant redonne les réglages de départ', () => {
    localStorage.setItem('teamtom.niveau', '"tout"');
    localStorage.setItem('teamtom.options', '{"donne":42,"sans":"nom"}');
    expect(lireReglages()).toEqual({ niveau: 'tout', options: OPTIONS_DEFAUT });
  });
});

describe('sa team, sur un seul téléphone', () => {
  it('une sur trois : cachées tant qu’on n’a pas demandé, puis on garde la sienne', () => {
    poser({ donne: 'trois' });
    commencer();
    const [lea, tom] = partie().joueurs.map((j) => j.choix.map((id) => trouverTeam(id)!.texte)) as [string[], string[]];
    for (const t of [...lea, ...tom]) expect(page()).not.toContain(t);
    appuyer('Voir mes trois teams');
    for (const t of tom) expect(page()).not.toContain(t);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`Team des personnages qui ${lea[1]!.replace(/[?().]/g, '.').replace(/ /g, '\\s')}`) }));
    expect(partie().joueurs[0].texte).toBe(lea[1]);
    // La porte s'est refermée sur la fiche.
    for (const t of [...lea, ...tom]) expect(page()).not.toContain(t);
    appuyer('Revoir les trois');
    appuyer('Voir mes trois teams');
    expect(screen.getAllByRole('button', { name: /Team des personnages/ })).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { pressed: true, name: /Team des personnages/ }));
    appuyer('C’est retenu');
    expect(bouton('Voir mes trois teams')).toBeInTheDocument();
    for (const t of [...lea, ...tom]) expect(page()).not.toContain(t);
  });

  it('écrite : refusée si vide de sens, gardée, puis cachée au joueur suivant', () => {
    poser({ donne: 'libre' });
    commencer();
    appuyer('Écrire ma team');
    const champ = () => screen.getByLabelText('C’est la team des personnages qui…');
    fireEvent.change(champ(), { target: { value: '??' } });
    appuyer('C’est ma team');
    expect(screen.getByRole('alert')).toHaveTextContent('Écris la règle de ta team');
    fireEvent.change(champ(), { target: { value: 'qui mangent des pamplemousses' } });
    appuyer('C’est ma team');
    expect(texteDe(partie().joueurs[0])).toBe('qui mangent des pamplemousses');
    expect(page()).not.toContain('pamplemousses');
    appuyer('C’est retenu');
    appuyer('Écrire ma team');
    expect(champ()).toHaveValue('');
    expect(screen.queryByRole('alert')).toBeNull();
    // Pas d'idée : le hasard s'en charge, mais il faut l'avoir lue avant de dire « retenu ».
    appuyer(/tire-m’en une/);
    expect(bouton('C’est retenu')).toBeDisabled();
  });
});

describe('en ligne', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FauxWS.tous = [];
    vi.stubGlobal('WebSocket', FauxWS);
  });
  afterEach(() => {
    vi.useRealTimers();
    FauxWS.surOuverture = null;
  });
  const reglages = { niveau: 'moyen' as const, options: { ...OPTIONS_DEFAUT, donne: 'trois' as const, manches: 3 } };
  const entrer = async (nom: string, avec: typeof reglages | typeof REGLAGES_DEFAUT, code?: string) => {
    const r = render(<EnLigne reglages={avec} surAccueil={vi.fn()} surLocal={vi.fn()} adresse="ws://salon/ws" />);
    const vue = within(r.container);
    fireEvent.change(vue.getByLabelText('Ton prénom'), { target: { value: nom } });
    if (code) fireEvent.change(vue.getByLabelText('Tu as reçu un code ?'), { target: { value: code } });
    fireEvent.click(vue.getByRole('button', { name: code ? 'Rejoindre' : 'Ouvrir une partie' }));
    await act(() => vi.advanceTimersByTimeAsync(60));
    localStorage.removeItem('teamtom.salon');
    return { ...r, vue };
  };
  const envoyes = () => FauxWS.tous.flatMap((w) => w.envoyes);

  it('les réglages de celui qui ouvre valent pour les deux, et les trois cartes restent chez lui', async () => {
    const salon = brancher();
    const lea = await entrer('Léa', reglages);
    const tom = await entrer('Tom', REGLAGES_DEFAUT, 'KZQB');
    const p = salon.serialiser().partie!;
    expect(p).toMatchObject({ niveau: 'moyen', edition: EDITION, options: { donne: 'trois', manches: 3 } });
    expect(tom.container).toHaveTextContent('Réglages : une team sur trois, premier à 3 manches.');
    const [siennes, autres] = p.joueurs.map((j) => j.choix.map((id) => trouverTeam(id)!.texte)) as [string[], string[]];
    for (const t of siennes) {
      expect(lea.container.textContent!.replace(/\u00a0/g, ' ')).toContain(t);
      expect(tom.container.textContent!.replace(/\u00a0/g, ' ')).not.toContain(t);
      expect(FauxWS.tous[1]!.recus.join()).not.toContain(t);
    }
    expect(FauxWS.tous[0]!.recus.join()).not.toContain(autres[0]!);
  });

  it('avec un salon pas encore mis à jour, la page se tait sur les réglages et la partie se joue', async () => {
    const salon = brancher({ ancien: true });
    const lea = await entrer('Léa', reglages);
    expect(envoyes().map((m) => m.t)).not.toContain('reglages');
    expect(envoyes()).toContainEqual({ t: 'niveau', niveau: 'tout' });
    expect(lea.vue.queryByRole('button', { name: 'Réglages' })).toBeNull();
    expect(lea.vue.queryByRole('button', { name: 'Moyennes' })).toBeNull();
    const tom = await entrer('Tom', reglages, 'KZQB');
    const secret = trouverTeam(salon.serialiser().partie!.joueurs[0].team)!;
    expect(secret.edition).toBe(1);
    fireEvent.pointerDown(lea.vue.getByRole('button', { name: /Maintenir pour ouvrir/ }), { button: 0, isPrimary: true });
    expect(lea.container.textContent!.replace(/\u00a0/g, ' ')).toContain(secret.texte);
    fireEvent.pointerUp(window);
    for (const x of [lea, tom]) {
      const porte = x.vue.getByRole('button', { name: /Maintenir pour ouvrir/ });
      fireEvent.pointerDown(porte, { button: 0, isPrimary: true });
      fireEvent.pointerUp(window);
      fireEvent.click(x.vue.getByRole('button', { name: 'C’est retenu' }));
      await act(() => vi.advanceTimersByTimeAsync(30));
    }
    expect(salon.serialiser().partie!.phase).toBe('proposer');
    expect(lea.container.querySelector('.machine')).not.toBeNull();
    expect(lea.container.querySelector('.indice')).toBeNull();
  });
});
