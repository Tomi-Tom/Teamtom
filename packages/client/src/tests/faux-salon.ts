/** Des fils de jeu factices, à brancher sur le vrai salon du serveur. */
import { act } from '@testing-library/react';

import type { MessageServeur } from '@teamtom/server/protocole';

import { Salon } from '../../../server/src/salon.js';

export class FauxWS {
  static readonly OPEN = 1;
  static tous: FauxWS[] = [];
  static surOuverture: ((ws: FauxWS) => void) | null = null;
  readyState = 0;
  envoyes: Record<string, unknown>[] = [];
  recus: string[] = [];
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
    const data = JSON.stringify(m);
    this.recus.push(data);
    this.onmessage?.({ data });
  }
}
export const dernier = () => FauxWS.tous.at(-1) as FauxWS;

/** Ce qu'un salon d'avant les réglages aurait envoyé : ni options, ni textes de team. */
const vieillir = (m: MessageServeur): MessageServeur => {
  if (m.t !== 'etat') return m;
  const vue = JSON.parse(JSON.stringify(m.vue)) as Record<string, unknown> & { partie: (Record<string, unknown> & { joueurs: Record<string, unknown>[] }) | null };
  for (const k of ['options', 'ancienne']) delete vue[k];
  for (const k of ['options', 'edition']) delete vue.partie?.[k];
  for (const j of vue.partie?.joueurs ?? []) for (const k of ['texte', 'choix', 'indice']) delete j[k];
  return { t: 'etat', vue: vue as unknown as typeof m.vue };
};

/** Branche les faux fils sur le vrai salon du serveur, ou sur un salon pas encore mis à jour. */
export const brancher = ({ ancien = false } = {}) => {
  const salon = new Salon('KZQB', { graine: () => 5 });
  let cx = 0;
  FauxWS.surOuverture = (ws) => {
    const id = `c${++cx}`;
    // Comme sur le réseau : la réponse n'arrive jamais pendant l'envoi.
    ws.surEnvoi = (m) => {
      const { edition, ...reste } = m;
      window.setTimeout(() => salon.recevoir(id, ancien ? reste : { ...reste, edition }), 5);
    };
    queueMicrotask(() => {
      salon.connecter(id, (m) => act(() => ws.recevoir(ancien ? vieillir(m) : m)));
      act(() => ws.ouvrir());
    });
  };
  return salon;
};
