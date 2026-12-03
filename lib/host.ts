import { byScore, INTRO_MS, Input, Phase, Player, Snapshot } from './game';
import { GAMES } from './games';
import { Ctx } from './games/types';

export type Sim = {
  phase: Phase;
  players: Map<string, Player>;
  totals: Record<string, number>;
  stop: number;
  state: any;
  phaseAt: number;
  feed: string;
  order: string[];
  points: Record<string, number>;
  note: string;
  won: boolean | null;
  champion: string;
};

export function newSim(): Sim {
  return {
    phase: 'lobby', players: new Map(), totals: {}, stop: 0, state: null, phaseAt: 0,
    feed: 'Scan the code to join.', order: [], points: {}, note: '', won: null, champion: '',
  };
}

const ctxOf = (s: Sim, now: number): Ctx => ({ players: s.players, now, feed: (text) => { s.feed = text; } });

export const currentGame = (s: Sim) => GAMES[s.stop];

export function startAdventure(s: Sim, now: number) {
  if (![...s.players.values()].some((p) => p.online)) return;
  s.totals = {};
  s.stop = 0;
  s.champion = '';
  s.won = null;
  s.phase = 'map';
  s.phaseAt = now;
  s.feed = `The Coal King is after the presents! ${GAMES.length} stops stand between the sleigh and home.`;
}

export function startIntro(s: Sim, now: number) {
  if (s.phase !== 'map') return;
  s.phase = 'intro';
  s.phaseAt = now;
  s.feed = currentGame(s).how;
}

export function advance(s: Sim, now: number) {
  if (s.phase !== 'results') return;
  if (s.stop < GAMES.length - 1) {
    s.stop++;
    s.phase = 'map';
    s.phaseAt = now;
    s.feed = `Next stop: ${currentGame(s).place}.`;
  } else {
    s.phase = 'finale';
    s.phaseAt = now;
    s.champion = byScore(s.totals)[0] || '';
    s.feed = `${s.players.get(s.champion)?.name || 'Someone'} wins the most candy canes!`;
  }
}

export function backToLobby(s: Sim) {
  s.phase = 'lobby';
  s.state = null;
  s.feed = 'Scan the code to join the next adventure.';
}

export function step(s: Sim, now: number, dt: number) {
  if (s.phase === 'intro' && now - s.phaseAt >= INTRO_MS) {
    let ids = [...s.players.values()].filter((p) => p.online).map((p) => p.id);
    if (!ids.length) ids = [...s.players.keys()];
    s.state = currentGame(s).init(ids, ctxOf(s, now));
    s.phase = 'play';
    s.phaseAt = now;
    s.feed = `${currentGame(s).title}: go!`;
    return;
  }
  if (s.phase !== 'play') return;
  const def = currentGame(s);
  const ctx = ctxOf(s, now);
  def.step(s.state, dt, ctx);
  if (def.done(s.state, ctx)) {
    const r = def.result(s.state, ctx);
    s.order = r.order;
    s.points = r.points;
    s.note = r.note;
    s.won = r.won;
    Object.entries(r.points).forEach(([id, n]) => (s.totals[id] = (s.totals[id] || 0) + n));
    s.phase = 'results';
    s.phaseAt = now;
    s.feed = r.note;
  }
}

export function onInput(s: Sim, inp: Input, now: number) {
  if (s.phase !== 'play' || !inp || !inp.id || !s.players.has(inp.id)) return;
  currentGame(s).input(s.state, inp, ctxOf(s, now));
}

export function snapshot(s: Sim, now: number): Snapshot {
  const def = currentGame(s);
  let timeLeft = 0;
  if (s.phase === 'intro') timeLeft = Math.ceil((INTRO_MS - (now - s.phaseAt)) / 1000);
  if (s.phase === 'play' && s.state?.endAt) timeLeft = Math.ceil((s.state.endAt - now) / 1000);
  return {
    phase: s.phase, stop: s.stop, stops: GAMES.length, gameId: def.id, title: def.title, place: def.place, how: def.how,
    timeLeft: Math.max(0, timeLeft), players: [...s.players.values()], totals: s.totals, feed: s.feed,
    view: s.phase === 'play' && s.state ? def.view(s.state, ctxOf(s, now)) : null,
    order: s.order, points: s.points, note: s.note, won: s.won, champion: s.champion,
  };
}
