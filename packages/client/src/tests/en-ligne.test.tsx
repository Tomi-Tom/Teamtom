/** Chacun le sien : le fil qui se rouvre, et deux téléphones sur un vrai salon. */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { texteTeam } from '@teamtom/engine';
import type { MessageServeur } from '@teamtom/server/protocole';

import { Salon } from '../../../server/src/salon.js';
import { CanalSalon, type EtatCanal } from '../en-ligne/canal.js';
import { EnLigne } from '../en-ligne/EnLigne.js';
import { lirePlace } from '../en-ligne/memoire.js';

class FauxWS {
  static readonly OPEN = 1;
  static tous: FauxWS[] = [];
  static surOuverture: ((ws: FauxWS) => void) | null = null;
  readyState = 0;
  envoyes: Record<string, unknown>[] = [];
  surEnvoi: ((m: Record<string, unknown>) => void) | null = null;
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(readonly url: string) {
    FauxWS.tous.push(this);
    FauxWS.surOuverture?.(this);
  }
  send(d: string) {
    const m = JSON.parse(d) as Record<string, unknown>;
    this.envoyes.push(m);
    this.surEnvoi?.(m);
  }
  close() {
    if (this.readyState === 3) return;
    this.readyState = 3;
    this.onclose?.();
  }
  ouvrir() {
    this.readyState = 1;
    this.onopen?.();
  }
  recevoir(m: MessageServeur) {
    this.onmessage?.({ data: JSON.stringify(m) });
  }
}
const dernier = () => FauxWS.tous.at(-1) as FauxWS;

beforeEach(() => {
  vi.useFakeTimers();
  FauxWS.tous = [];
  FauxWS.surOuverture = null;
  vi.stubGlobal('WebSocket', FauxWS);
  window.history.replaceState(null, '', '/');
});
afterEach(() => {
  vi.useRealTimers();
});

describe('le fil', () => {
  const ouvrir = (demande: ConstructorParameters<typeof CanalSalon>[1]) => {
    const vu: { etat: EtatCanal | null } = { etat: null };
    const canal = new CanalSalon('ws://salon/ws', demande, (e) => (vu.etat = e));
    return { canal, vu };
  };

  it('ouvre une partie, garde la place, et revient avec le jeton après une coupure', () => {
    const { canal } = ouvrir({ creer: true, nom: 'Léa' });
    expect(dernier().url).toBe('ws://salon/ws?creer=1');
    dernier().ouvrir();
    expect(dernier().envoyes[0]).toMatchObject({ t: 'entrer', nom: 'Léa' });
    dernier().recevoir({ t: 'bienvenue', code: 'KZQB', jeton: 'secret' });
    expect(lirePlace()).toEqual({ code: 'KZQB', jeton: 'secret' });
    dernier().close();
    vi.advanceTimersByTime(600);
    expect(FauxWS.tous).toHaveLength(2);
    expect(dernier().url).toBe('ws://salon/ws?code=KZQB');
    dernier().ouvrir();
    expect(dernier().envoyes[0]).toMatchObject({ t: 'entrer', jeton: 'secret' });
    canal.arreter();
  });

  it('une ligne morte qui se croit ouverte est rouverte', () => {
    const { canal } = ouvrir({ creer: true, nom: 'Léa' });
    dernier().ouvrir();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(dernier().envoyes.at(-1)).toEqual({ t: 'ping' });
    vi.advanceTimersByTime(7000);
    expect(FauxWS.tous).toHaveLength(2);
    // Une réponse, elle, suffit à rassurer.
    dernier().ouvrir();
    document.dispatchEvent(new Event('visibilitychange'));
    dernier().recevoir({ t: 'pong' });
    vi.advanceTimersByTime(7000);
    expect(FauxWS.tous).toHaveLength(2);
    canal.arreter();
  });

  it('une partie inconnue arrête les tentatives et oublie la place', () => {
    localStorage.setItem('teamtom.salon', JSON.stringify({ code: 'ZZZZ', jeton: 'x' }));
    const { vu } = ouvrir({ creer: false, code: 'ZZZZ', jeton: 'x' });
    dernier().ouvrir();
    dernier().recevoir({ t: 'erreur', code: 'salon-inconnu', message: 'Aucune partie.' });
    vi.advanceTimersByTime(20_000);
    expect(FauxWS.tous).toHaveLength(1);
    expect(vu.etat?.fin?.message).toBe('Aucune partie.');
    expect(lirePlace()).toBeNull();
  });
});

describe('deux téléphones', () => {
  /** Branche les faux fils sur le vrai salon du serveur. */
  const brancher = () => {
    const salon = new Salon('KZQB', { graine: () => 5 });
    let cx = 0;
    FauxWS.surOuverture = (ws) => {
      const id = `c${++cx}`;
      // Comme sur le réseau : la réponse n'arrive jamais pendant l'envoi.
      ws.surEnvoi = (m) => void window.setTimeout(() => salon.recevoir(id, m), 5);
      queueMicrotask(() => {
        salon.connecter(id, (m) => act(() => ws.recevoir(m)));
        act(() => ws.ouvrir());
      });
    };
    return salon;
  };
  const props = { niveau: 'facile' as const, surAccueil: vi.fn(), surLocal: vi.fn(), adresse: 'ws://salon/ws' };
  const entrer = async (nom: string, bouton: string, code?: string) => {
    const r = render(<EnLigne {...props} />);
    const vue = within(r.container);
    fireEvent.change(vue.getByLabelText('Ton prénom'), { target: { value: nom } });
    if (code) fireEvent.change(vue.getByLabelText('Tu as reçu un code ?'), { target: { value: code } });
    fireEvent.click(vue.getByRole('button', { name: bouton }));
    await act(() => vi.advanceTimersByTimeAsync(30));
    localStorage.removeItem('teamtom.salon');
    return { ...r, vue };
  };

  it('jouent la même partie, sans jamais voir la team d’en face, et la correction passe', async () => {
    const salon = brancher();
    const lea = await entrer('Léa', 'Ouvrir une partie');
    expect(lea.container).toHaveTextContent('KZQB');
    const tom = await entrer('Tom', 'Rejoindre', 'kz qb');
    const tels = [lea, tom] as const;
    const partie = () => {
      const p = salon.serialiser().partie;
      if (!p) throw new Error('pas de partie');
      return p;
    };
    const teams = partie().joueurs.map((j) => texteTeam(j.team) as string);
    const clic = async (qui: 0 | 1, nom: string | RegExp) => {
      fireEvent.click(tels[qui].vue.getByRole('button', { name: nom }));
      await act(() => vi.advanceTimersByTimeAsync(20));
    };

    for (const c of [0, 1] as const) {
      const porte = tels[c].vue.getByRole('button', { name: /Maintenir pour ouvrir/ });
      fireEvent.pointerDown(porte, { button: 0, isPrimary: true });
      expect(tels[c].container).toHaveTextContent(teams[c] as string);
      expect(tels[c].container).not.toHaveTextContent(teams[1 - c] as string);
      fireEvent.pointerUp(window);
      await clic(c, 'C’est retenu');
    }
    const a = partie().actif;
    const b = (1 - a) as 0 | 1;
    expect(tels[a].container).toHaveTextContent('Propose un personnage');
    expect(tels[b].container).toHaveTextContent('cherche un personnage');
    expect(tels[b].vue.getByRole('button', { name: 'Imprimer' })).toBeDisabled();

    const champ = tels[a].vue.getByRole('textbox');
    fireEvent.change(champ, { target: { value: 'Shrek' } });
    await clic(a, 'Imprimer');
    // Le champ reste là pendant l'attente : le clavier du téléphone ne se ferme pas.
    expect(tels[a].vue.getByRole('textbox')).toBe(champ);
    expect(champ).toHaveValue('');
    expect(tels[b].container).toHaveTextContent(`Ta team : ${teams[b] as string}`);
    await clic(b, 'Dedans');
    expect(tels[a].container).toHaveTextContent('Shrek : dedans');
    // Seul le propriétaire de la porte peut corriger.
    expect(tels[a].vue.queryByTitle('Corriger cette étiquette')).toBeNull();
    fireEvent.click(tels[b].vue.getByTitle('Corriger cette étiquette'));
    await clic(b, 'En fait, dehors');
    for (const t of tels) expect(t.container).toHaveTextContent('Shrek : dehorscorrigée');
    expect(tels[a].container).not.toHaveTextContent(teams[b] as string);

    // L'un perd le réseau : l'autre est prévenu.
    act(() => salon.deconnecter(`c${b + 1}`));
    expect(tels[a].container).toHaveTextContent('n’est plus là. Sa place est gardée.');
  });
});

describe('la porte d’entrée', () => {
  const props = { niveau: 'facile' as const, surAccueil: vi.fn(), adresse: 'ws://salon/ws' };

  it('sans serveur, annonce que ça arrive et propose un seul téléphone', () => {
    const local = vi.fn();
    render(<EnLigne {...props} adresse={null} surLocal={local} />);
    expect(screen.getByRole('heading', { name: 'Bientôt' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Jouer sur un seul téléphone' }));
    expect(local).toHaveBeenCalled();
    expect(FauxWS.tous).toHaveLength(0);
  });

  it('remplit le code d’une invitation et refuse un code qui n’en est pas un', () => {
    window.history.replaceState(null, '', '/?salon=kzqb');
    render(<EnLigne {...props} surLocal={vi.fn()} />);
    const code = screen.getByLabelText('Le code de l’invitation');
    expect(code).toHaveValue('KZQB');
    fireEvent.change(screen.getByLabelText('Ton prénom'), { target: { value: 'Tom' } });
    fireEvent.change(code, { target: { value: 'K1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Rejoindre' }));
    expect(screen.getByRole('alert')).toHaveTextContent('quatre lettres');
    expect(FauxWS.tous).toHaveLength(0);
  });
});
