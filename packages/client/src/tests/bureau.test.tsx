/** L'ordinateur : les raccourcis, le secret, et ce qui part vers l'autre écran. */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { texteTeam } from '@teamtom/engine';

import { App } from '../App.js';
import { EnLigne } from '../en-ligne/EnLigne.js';
import { lirePartie } from '../lib/memoire.js';
import { REPIT_MS } from '../lib/raccourcis.js';
import { FauxWS, brancher } from './faux-salon.js';
import { REGLAGES_DEFAUT } from '../lib/reglages.js';

const partie = () => {
  const p = lirePartie();
  if (!p) throw new Error('pas de partie');
  return p;
};
/** Le texte affiché, sans les espaces insécables que la page ajoute. */
const page = () => (document.body.textContent ?? '').replace(/\u00a0/g, ' ');
const secrets = () => partie().joueurs.map((j) => texteTeam(j.team) as string);
const rienNeFuit = () => {
  for (const s of secrets()) expect(page()).not.toContain(s);
};
const attendre = (ms = REPIT_MS + 50) => act(() => vi.advanceTimersByTimeAsync(ms));
/** Une touche, là où est le curseur, comme au clavier. */
const bas = (key: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key });
const haut = (key: string) => fireEvent.keyUp(document.activeElement ?? document.body, { key });
const appuyer = (nom: string) => fireEvent.click(screen.getByRole('button', { name: nom }));
const proposer = (nom: string) => {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: nom } });
  appuyer('Imprimer');
};

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  vi.stubGlobal('matchMedia', (media: string) => ({
    media,
    matches: !media.includes('reduced-motion'),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.documentElement.classList.remove('grand', 'bureau');
});

async function commencer() {
  render(<App />);
  const porte = within(screen.getByRole('form', { name: 'Sur le même écran' }));
  const [a, b] = porte.getAllByPlaceholderText('Prénom') as [HTMLElement, HTMLElement];
  fireEvent.change(a, { target: { value: 'Léa' } });
  fireEvent.change(b, { target: { value: 'Tom' } });
  appuyer('Distribuer les teams');
  for (const nom of ['Léa', 'Tom']) {
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(`${nom}, à toi l’écran`);
    await attendre();
    bas('Enter');
    expect(partie().phase).toBe('preparation');
    bas('t');
    expect(page()).toContain(secrets()[nom === 'Léa' ? 0 : 1]);
    haut('t');
    rienNeFuit();
    bas('Enter');
  }
  await attendre();
}

describe('à deux devant le même ordinateur', () => {
  it('un prénom manquant se dit sur la porte, sans quitter l’accueil', () => {
    render(<App />);
    appuyer('Distribuer les teams');
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Chacun son écran' })).toBeInTheDocument();
  });

  it('en ligne, Entrée ouvre une partie, ou la rejoint si un code est tapé', () => {
    for (const code of ['', 'kzqb']) {
      FauxWS.tous = [];
      FauxWS.surOuverture = null;
      vi.stubGlobal('WebSocket', FauxWS);
      const { unmount } = render(<App />);
      const porte = within(screen.getByRole('region', { name: 'Chacun son écran' }));
      const prenom = porte.getByPlaceholderText('Prénom');
      fireEvent.keyDown(prenom, { key: 'Enter' });
      expect(porte.getByRole('alert')).toHaveTextContent('Écris d’abord ton prénom.');
      fireEvent.change(prenom, { target: { value: 'Léa' } });
      fireEvent.change(porte.getByPlaceholderText('KZQB'), { target: { value: code } });
      fireEvent.keyDown(prenom, { key: 'Enter' });
      expect(FauxWS.tous.at(-1)?.url).toMatch(code ? /\?code=KZQB$/ : /\?creer=1$/);
      unmount();
      sessionStorage.clear();
      localStorage.clear();
    }
  });

  it('se joue aux flèches, et T ne montre la team que tenue, à celui qui répond', async () => {
    await commencer();
    expect(partie().phase).toBe('proposer');
    expect(screen.getByRole('textbox')).toHaveFocus();
    proposer('Shrek');
    await attendre();
    const [a, b] = secrets() as [string, string];
    const [sienne, autre] = partie().actif === 0 ? [b, a] : [a, b];
    bas('T');
    expect(page()).toContain(sienne);
    expect(page()).not.toContain(autre);
    haut('T');
    rienNeFuit();
    bas('ArrowRight');
    expect(partie().joueurs.flatMap((j) => j.porte)[0]).toMatchObject({ nom: 'Shrek', verdict: 'dedans' });
    expect(screen.getByRole('textbox')).toHaveFocus();
    proposer('Heidi');
    await attendre();
    bas('ArrowDown');
    expect(partie().inconnu).toBe('Heidi');
    proposer('Mario');
    await attendre();
    bas('ArrowLeft');
    expect(partie().joueurs.flatMap((j) => j.porte).find((e) => e.nom === 'Mario')).toMatchObject({ verdict: 'dehors' });
  });

  it('les raccourcis se taisent dans le champ, sous une feuille, et juste après un changement', async () => {
    await commencer();
    for (const k of ['t', 'ArrowLeft', 'ArrowRight', 'ArrowDown']) bas(k);
    expect(partie().phase).toBe('proposer');
    rienNeFuit();
    proposer('Shrek');
    bas('ArrowRight');
    expect(partie().phase).toBe('juger');
    await attendre();
    appuyer('Menu');
    bas('ArrowRight');
    bas('t');
    expect(partie().phase).toBe('juger');
    rienNeFuit();
    bas('Escape');
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.keyDown(document.body, { key: 'ArrowRight', ctrlKey: true });
    fireEvent.keyDown(document.body, { key: 'ArrowRight', repeat: true });
    expect(partie().phase).toBe('juger');
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    expect(partie().phase).toBe('proposer');
  });
});

describe('chacun son ordinateur', () => {
  it('ma team reste ouverte chez moi ; celle d’en face n’est ni envoyée ni affichée', async () => {
    FauxWS.tous = [];
    vi.stubGlobal('WebSocket', FauxWS);
    const salon = brancher();
    const props = { reglages: REGLAGES_DEFAUT, surAccueil: vi.fn(), surLocal: vi.fn(), adresse: 'ws://salon/ws' };
    const entrer = async (nom: string, code: string | null) => {
      const r = render(<EnLigne {...props} entree={{ nom, code }} />);
      await attendre(30);
      localStorage.removeItem('teamtom.salon');
      return { ...r, vue: within(r.container) };
    };
    const ecrans = [await entrer('Léa', null), await entrer('Tom', 'KZQB')] as const;
    const enCours = () => {
      const p = salon.serialiser().partie;
      if (!p) throw new Error('pas de partie');
      return p;
    };
    const teams = enCours().joueurs.map((j) => ({ id: j.team as string, texte: texteTeam(j.team) as string }));
    const verifier = () => {
      for (const c of [0, 1] as const) {
        const autre = teams[1 - c] as { id: string; texte: string };
        expect(ecrans[c].container).not.toHaveTextContent(autre.texte);
        const vues = (FauxWS.tous[c] as FauxWS).recus.map((x) => JSON.parse(x) as { t: string; vue?: { partie: { joueurs: { team: string | null }[] } | null } });
        for (const v of vues) if (v.vue?.partie) expect(v.vue.partie.joueurs[1 - c]?.team).toBeNull();
      }
    };
    for (const c of [0, 1] as const) {
      fireEvent.click(ecrans[c].vue.getByRole('button', { name: 'Ouvrir ton casier' }));
      // Personne à côté : la porte reste ouverte sans la tenir.
      expect(ecrans[c].container).toHaveTextContent(teams[c]?.texte ?? '?');
      verifier();
      fireEvent.click(ecrans[c].vue.getByRole('button', { name: 'C’est retenu' }));
      await attendre(20);
    }
    for (const c of [0, 1] as const) {
      expect(ecrans[c].container).toHaveTextContent('Ta team');
      expect(ecrans[c].container).toHaveTextContent(`La team de ${c === 0 ? 'Tom' : 'Léa'}`);
      expect(ecrans[c].container).toHaveTextContent(teams[c]?.texte ?? '?');
    }
    verifier();

    const lea = ecrans[0];
    fireEvent.click(lea.vue.getByRole('button', { name: 'Cacher' }));
    expect(lea.container).not.toHaveTextContent(teams[0]?.texte ?? '?');

    // Fiche cachée, l'étiqueteuse ne la répète pas au moment de répondre.
    const a = enCours().actif;
    const jouer = async (c: 0 | 1, nom: string) => {
      fireEvent.change(ecrans[c].vue.getByRole('textbox'), { target: { value: nom } });
      fireEvent.click(ecrans[c].vue.getByRole('button', { name: 'Imprimer' }));
      await attendre(20);
      expect(lea.container).not.toHaveTextContent(teams[0]?.texte ?? '?');
      fireEvent.click(ecrans[c === 0 ? 1 : 0].vue.getByRole('button', { name: 'Dedans' }));
      await attendre(20);
    };
    await jouer(a, 'Shrek');
    await jouer(a === 0 ? 1 : 0, 'Mario');
    verifier();
    fireEvent.click(lea.vue.getByRole('button', { name: 'Voir ma team' }));
    expect(lea.container).toHaveTextContent(teams[0]?.texte ?? '?');
  });
});

describe('la tablette', () => {
  it('garde son propre dessin : ni la scène de l’ordinateur, ni ses raccourcis', () => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      media,
      matches: !media.includes('reduced-motion') && !media.includes('pointer: fine'),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    const { container } = render(<App />);
    expect(document.documentElement).toHaveClass('grand');
    expect(document.documentElement).not.toHaveClass('bureau');
    expect(container.querySelector('.accueil-grand')).toBeInTheDocument();
    expect(container.querySelector('.b-scene, kbd')).toBeNull();
  });
});
