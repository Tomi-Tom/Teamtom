/** Une partie sur un seul téléphone, du premier prénom à la revanche. */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { texteTeam } from '@teamtom/engine';

import { App } from '../App.js';
import { lirePartie } from '../lib/memoire.js';

const bouton = (nom: string | RegExp) => screen.getByRole('button', { name: nom });
const appuyer = (nom: string | RegExp) => fireEvent.click(bouton(nom));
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

function commencer() {
  const rendu = render(<App />);
  appuyer(/Un seul téléphone/);
  const [a, b] = screen.getAllByPlaceholderText('Prénom') as [HTMLElement, HTMLElement];
  fireEvent.change(a, { target: { value: 'Léa' } });
  fireEvent.change(b, { target: { value: 'Tom' } });
  appuyer('Distribuer les teams');
  return rendu;
}
function regarder(nom: string) {
  const porte = bouton(`Maintenir pour ouvrir le casier de ${nom}`);
  fireEvent.pointerDown(porte, { button: 0, isPrimary: true });
  fireEvent.pointerUp(window);
}
function preparer() {
  for (const nom of ['Léa', 'Tom']) {
    regarder(nom);
    appuyer('C’est retenu');
  }
}
const ecrire = (texte: string, valider: string) => {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: texte } });
  appuyer(valider);
};
let n = 0;
const proposer = () => ecrire(`Personnage ${++n}`, 'Imprimer');

beforeEach(() => {
  sessionStorage.clear();
  window.history.replaceState(null, '', '/');
  n = 0;
});

describe('un seul téléphone', () => {
  it('se joue en entier : propositions, règle ratée, règle trouvée, dernière chance, revanche', async () => {
    commencer();
    preparer();
    const premier = partie().premier;
    // Deux tours sans règle.
    for (let i = 0; i < 4; i++) {
      proposer();
      appuyer(i % 2 ? 'Dehors' : 'Dedans');
    }
    expect(partie().tour).toBe(3);
    expect(screen.getByText(/tu peux tenter la règle/)).toBeInTheDocument();

    proposer();
    appuyer('Je ne connais pas');
    expect(screen.getByText(/ne connaît pas Personnage 5/)).toBeInTheDocument();
    proposer();
    appuyer('Dedans');
    ecrire('qui ont une cape', 'Tenter');
    expect(partie().attente).toBe('ont une cape');
    appuyer('Non, raté');
    expect(screen.getByText('raté')).toBeInTheDocument();
    proposer();
    appuyer('Dehors');
    appuyer('Je passe');

    // Le premier trouve : l'autre a encore un tour.
    proposer();
    appuyer('Dedans');
    ecrire('sont verts', 'Tenter');
    appuyer('Oui, trouvé');
    expect(screen.getByText(/Dernière chance/)).toBeInTheDocument();
    rienNeFuit();
    proposer();
    appuyer('Dehors');
    appuyer('Je passe');

    expect(partie().joueurs[premier].victoires).toBe(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(`${partie().joueurs[premier].nom} gagne`);
    for (const s of secrets()) await waitFor(() => expect(page()).toContain(s), { timeout: 3000 });
    appuyer('Rejouer');
    expect(partie().manche).toBe(2);
    expect(bouton('Maintenir pour ouvrir le casier de Léa')).toBeInTheDocument();
    rienNeFuit();
  });

  it('refuse un personnage déjà collé, sans effacer ce qu’on a tapé', () => {
    commencer();
    preparer();
    ecrire('Shrek', 'Imprimer');
    appuyer('Dedans');
    ecrire('Mickey', 'Imprimer');
    appuyer('Dedans');
    ecrire('SHREK', 'Imprimer');
    expect(screen.getByRole('alert')).toHaveTextContent('SHREK est déjà sur la porte.');
    expect(screen.getByRole('textbox')).toHaveValue('SHREK');
  });

  it('corrige une étiquette en rappelant à qui est la porte', () => {
    commencer();
    preparer();
    ecrire('Shrek', 'Imprimer');
    appuyer('Dedans');
    const proprietaire = partie().joueurs.find((j) => j.porte.length > 0);
    fireEvent.click(screen.getByTitle('Corriger cette étiquette'));
    const feuille = within(screen.getByRole('dialog'));
    expect(feuille.getByText(new RegExp(`à ${proprietaire?.nom ?? '?'} de décider`))).toBeInTheDocument();
    fireEvent.click(feuille.getByRole('button', { name: 'En fait, dehors' }));
    expect(screen.getByText('corrigée')).toBeInTheDocument();
    expect(partie().joueurs.flatMap((j) => j.porte)[0]).toMatchObject({ verdict: 'dehors', corrigee: true });
  });

  it('classe l’étiquette au glissement, mais pas pour un petit geste', () => {
    commencer();
    preparer();
    ecrire('Shrek', 'Imprimer');
    const glisser = (dx: number) => {
      const e = screen.getByTestId('a-juger');
      fireEvent.pointerDown(e, { button: 0, pointerId: 1, clientX: 200 });
      fireEvent.pointerMove(e, { pointerId: 1, clientX: 200 + dx });
      fireEvent.pointerUp(e, { pointerId: 1, clientX: 200 + dx });
    };
    glisser(30);
    expect(partie().phase).toBe('juger');
    glisser(-130);
    expect(partie().joueurs.flatMap((j) => j.porte)[0]).toMatchObject({ nom: 'Shrek', verdict: 'dehors' });
  });
});

describe('la porte en jeu', () => {
  afterEach(() => vi.useRealTimers());
  const devant = () => document.querySelector('.casier.devant')?.getAttribute('aria-label');

  it('laisse voir l’étiquette se coller, puis change ; sans attendre quand on passe', () => {
    vi.useFakeTimers();
    commencer();
    preparer();
    const portes = () => partie().joueurs.map((j) => `Casier de ${j.nom}`);
    const enJeu = () => portes()[1 - partie().actif];
    proposer();
    const avant = devant();
    appuyer('Dedans');
    expect(devant()).toBe(avant);
    act(() => vi.advanceTimersByTime(1200));
    expect(devant()).toBe(enJeu());
    for (let i = 0; i < 3; i++) {
      proposer();
      appuyer('Dedans');
      act(() => vi.advanceTimersByTime(1200));
    }
    proposer();
    appuyer('Dedans');
    act(() => vi.advanceTimersByTime(3000));
    appuyer('Je passe');
    act(() => vi.advanceTimersByTime(1));
    expect(devant()).toBe(enJeu());
  });
});

describe('le secret', () => {
  it('ne s’affiche que porte maintenue, et se referme pour tout ce qui interrompt', () => {
    commencer();
    rienNeFuit();
    const secret = secrets()[0] as string;
    const porte = bouton('Maintenir pour ouvrir le casier de Léa');
    expect(bouton('C’est retenu')).toBeDisabled();
    const fermetures: [string, () => void][] = [
      ['doigt levé', () => fireEvent.pointerUp(window)],
      ['geste interrompu', () => fireEvent(window, new Event('pointercancel'))],
      ['focus perdu', () => fireEvent.blur(window)],
      ['rotation', () => fireEvent(window, new Event('resize'))],
      ['arrière-plan', () => fireEvent(document, new Event('visibilitychange'))],
    ];
    for (const [quoi, fermer] of fermetures) {
      fireEvent.pointerDown(porte, { button: 0, isPrimary: true });
      expect(page(), quoi).toContain(secret);
      fermer();
      expect(page(), quoi).not.toContain(secret);
    }
    fireEvent.keyDown(porte, { key: ' ' });
    expect(page()).toContain(secret);
    fireEvent.keyUp(porte, { key: ' ' });
    rienNeFuit();
  });

  it('en jeu, on ne revoit que la team de celui qui répond, au moment de répondre', () => {
    commencer();
    preparer();
    expect(screen.queryByRole('button', { name: /Revoir ma team/ })).toBeNull();
    proposer();
    const [a, b] = secrets() as [string, string];
    const [sienne, autre] = partie().actif === 0 ? [b, a] : [a, b];
    fireEvent.pointerDown(bouton(/Revoir ma team/), { button: 0, isPrimary: true });
    expect(page()).toContain(sienne);
    expect(page()).not.toContain(autre);
    // La réponse part pendant que la porte est tenue : rien ne reste ouvert.
    appuyer('Dedans');
    rienNeFuit();
  });

  it('après un rechargement, la partie est là et rien n’est ouvert', () => {
    const { unmount } = commencer();
    fireEvent.pointerDown(bouton('Maintenir pour ouvrir le casier de Léa'), { button: 0, isPrimary: true });
    unmount();
    const second = render(<App />);
    expect(bouton('Maintenir pour ouvrir le casier de Léa')).toBeInTheDocument();
    rienNeFuit();
    preparer();
    ecrire('Shrek', 'Imprimer');
    second.unmount();
    render(<App />);
    expect(screen.getByTestId('a-juger')).toHaveTextContent('Shrek');
    rienNeFuit();
  });

  it('une nouvelle visite passe par l’accueil et propose de reprendre', () => {
    commencer().unmount();
    sessionStorage.clear();
    render(<App />);
    appuyer(/Reprendre.*Léa contre Tom/);
    expect(bouton('Maintenir pour ouvrir le casier de Léa')).toBeInTheDocument();
  });

  it('une sauvegarde abîmée ne bloque pas le jeu', () => {
    localStorage.setItem('teamtom.partie', '{"v":1,"partie":{"phase":"juger"}}');
    sessionStorage.setItem('teamtom.ecran', '"local"');
    render(<App />);
    expect(bouton(/Un seul téléphone/)).toBeInTheDocument();
  });
});

it('le bouton retour du téléphone ferme la feuille ouverte', async () => {
  render(<App />);
  appuyer('Les règles');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  act(() => window.history.back());
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});
