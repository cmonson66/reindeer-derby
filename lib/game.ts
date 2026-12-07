// One color per player, so there are enough for a big family.
export const COLORS = ['#C8323A', '#2F6FE0', '#2F8F5B', '#8250DF', '#B7791F', '#D6409F', '#0E9AA7', '#E8590C', '#6BA81E', '#5BB8F5', '#8B5A2B', '#6B7280'];
export const DEER = ['Dasher', 'Dancer', 'Prancer', 'Vixen', 'Comet', 'Cupid', 'Donner', 'Blitzen'];

export const INTRO_MS = 5000;

export type Player = { id: string; name: string; color: string; deer: string; kid: boolean; online: boolean };
export type Phase = 'lobby' | 'map' | 'tutorial' | 'intro' | 'play' | 'results' | 'finale';

// Every phone message has a type "t" and optional value "v" and count "n".
export type Input = { id: string; t: string; v?: any; n?: number };

export type Snapshot = {
  phase: Phase;
  stop: number;
  stops: number;
  gameId: string;
  title: string;
  place: string;
  how: string;
  steps: [string, string][];
  ready: string[];
  timeLeft: number;
  players: Player[];
  totals: Record<string, number>;
  feed: string;
  view: any;
  order: string[];
  points: Record<string, number>;
  note: string;
  won: boolean | null;
  champion: string;
};

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function roomCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < 4; i++) out += letters[Math.floor(Math.random() * letters.length)];
  return out;
}

export function ordinal(n: number): string {
  return ['1st', '2nd', '3rd'][n - 1] || n + 'th';
}

export function randomId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

// Candy canes for a finishing order: 10, 7, 5, 4, then 3 for everyone else.
export function rankPoints(order: string[]): Record<string, number> {
  const table = [10, 7, 5, 4];
  const out: Record<string, number> = {};
  order.forEach((id, i) => (out[id] = table[i] ?? 3));
  return out;
}

export function byScore(scores: Record<string, number>): string[] {
  return Object.keys(scores).sort((a, b) => scores[b] - scores[a]);
}
