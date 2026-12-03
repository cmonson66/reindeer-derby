export const COLORS = ['#C8323A', '#2F6FE0', '#2F8F5B', '#8250DF', '#B7791F', '#D6409F', '#0E9AA7', '#E8590C'];
export const DEER = ['Dasher', 'Dancer', 'Prancer', 'Vixen', 'Comet', 'Cupid', 'Donner', 'Blitzen'];

export const FINISH = 100;
export const RACE_MS = 45000;
export const COUNTDOWN_MS = 10000;
export const STRIDE = 0.9;
export const KID_BONUS = 1.5;
export const HEAT_SIZE = 5;
export const DIGS_NEEDED = 4;

export type Player = { id: string; name: string; color: string; deer: string; kid: boolean; online: boolean };
export type Status = 'run' | 'drift' | 'ice' | 'spin' | 'frozen' | 'done';
export type Power = '' | 'carrot' | 'grinch';
export type Phase = 'lobby' | 'countdown' | 'race' | 'results' | 'champion';

export type RacerView = { id: string; pos: number; status: Status; power: Power; place: number; digs: number };

export type Snapshot = {
  phase: Phase;
  label: string;
  isFinal: boolean;
  timeLeft: number;
  racers: RacerView[];
  order: string[];
  players: Player[];
  canes: Record<string, number>;
  bets: Record<string, number>;
  feed: string;
  champion: string;
};

export type Input = { id: string; strides?: number; digs?: number; use?: Power; bet?: string };

export function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function makeHeats(ids: string[]): string[][] {
  if (ids.length <= HEAT_SIZE) return [ids];
  const k = Math.ceil(ids.length / HEAT_SIZE);
  const heats: string[][] = Array.from({ length: k }, () => []);
  ids.forEach((id, i) => heats[i % k].push(id));
  return heats;
}

export function roomCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < 4; i++) out += letters[Math.floor(Math.random() * letters.length)];
  return out;
}

export function ordinal(n: number): string {
  return ['1st', '2nd', '3rd', '4th', '5th'][n - 1] || n + 'th';
}

export function randomId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
