/** Les bruits du couloir, fabriqués sur place : aucun fichier à charger. */
import { bus, contexte, lireVolume } from '@tombp/arcade';

let bruitBlanc: AudioBuffer | null = null;

interface Souffle {
  f: number;
  q: number;
  duree: number;
  gain: number;
  retard?: number;
}

function souffle(ctx: AudioContext, sortie: AudioNode, s: Souffle): void {
  if (!bruitBlanc) {
    bruitBlanc = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = bruitBlanc.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + (s.retard ?? 0);
  const src = ctx.createBufferSource();
  src.buffer = bruitBlanc;
  const filtre = ctx.createBiquadFilter();
  filtre.type = 'bandpass';
  filtre.frequency.value = s.f;
  filtre.Q.value = s.q;
  const env = ctx.createGain();
  env.gain.setValueAtTime(s.gain, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + s.duree);
  src.connect(filtre).connect(env).connect(sortie);
  src.start(t);
  src.stop(t + s.duree + 0.02);
}

function note(ctx: AudioContext, sortie: AudioNode, f: number, vers: number, duree: number, gain: number, retard = 0, type: OscillatorType = 'triangle'): void {
  const t = ctx.currentTime + retard;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(vers, t + duree);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(gain, t + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(env).connect(sortie);
  o.start(t);
  o.stop(t + duree + 0.03);
}

function jouer(son: (ctx: AudioContext, sortie: AudioNode) => void): void {
  const ctx = contexte();
  const sortie = bus();
  if (!ctx || !sortie || lireVolume() <= 0) return;
  try {
    son(ctx, sortie);
  } catch {
    // Un son raté ne doit jamais arrêter la partie.
  }
}

export const sons = {
  /** La molette avance d'une lettre. */
  cran: () => jouer((c, s) => souffle(c, s, { f: 3200, q: 3, duree: 0.025, gain: 0.5 })),
  /** La gâchette coupe le ruban. */
  coupe: () =>
    jouer((c, s) => {
      souffle(c, s, { f: 1500, q: 1.2, duree: 0.05, gain: 0.8 });
      souffle(c, s, { f: 4200, q: 2, duree: 0.06, gain: 0.7, retard: 0.07 });
      note(c, s, 170, 80, 0.07, 0.4, 0.07, 'square');
    }),
  dedans: () =>
    jouer((c, s) => {
      souffle(c, s, { f: 900, q: 1, duree: 0.05, gain: 0.5 });
      note(c, s, 587, 590, 0.1, 0.35, 0.03);
      note(c, s, 880, 884, 0.18, 0.35, 0.11);
    }),
  dehors: () =>
    jouer((c, s) => {
      souffle(c, s, { f: 700, q: 1, duree: 0.05, gain: 0.5 });
      note(c, s, 233, 175, 0.2, 0.42, 0.03);
    }),
  /** La tôle : un choc sourd, et la porte qui sonne un peu. */
  porte: () =>
    jouer((c, s) => {
      note(c, s, 120, 60, 0.14, 0.7, 0, 'sine');
      souffle(c, s, { f: 620, q: 9, duree: 0.28, gain: 1.4 });
      souffle(c, s, { f: 1450, q: 12, duree: 0.2, gain: 1, retard: 0.012 });
    }),
};
