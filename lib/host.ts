import { byScore, COLORS, INTRO_MS, Input, Phase, Player, Snapshot } from './game';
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
  ready: Set<string>;
  order: string[];
  points: Record<string, number>;
  note: string;
  won: boolean | null;
  champion: string;
};

export function newSim(): Sim {
  return {
    phase: 'lobby', players: new Map(), totals: {}, stop: 0, state: null, phaseAt: 0,
    feed: 'Scan the code to join.', ready: new Set(), order: [], points: {}, note: '', won: null, champion: '',
  };
}

const ctxOf = (s: Sim, now: number): Ctx => ({ players: s.players, now, feed: (text) => { s.feed = text; } });

export const currentGame = (s: Sim) => GAMES[s.stop];

const onlineIds = (s: Sim) => [...s.players.values()].filter((p) => p.online).map((p) => p.id);

// Adds or updates a player who joined. Each color belongs to one player: if the color they
// asked for is taken, they keep their old one or get the next free color.
export function admit(s: Sim, p: { id: string; name: string; color: string; deer: string; kid: boolean }) {
  const existing = s.players.get(p.id);
  const taken = new Set([...s.players.values()].filter((x) => x.id !== p.id).map((x) => x.color));
  let color = p.color;
  if (!COLORS.includes(color) || taken.has(color)) {
    color = existing && !taken.has(existing.color) ? existing.color : COLORS.find((c) => !taken.has(c)) || p.color;
  }
  s.players.set(p.id, { id: p.id, name: String(p.name).slice(0, 14), color, deer: p.deer, kid: !!p.kid, online: true });
}

// Players who left before the game started give their colors back.
function dropOffline(s: Sim) {
  [...s.players.values()].forEach((p) => { if (!p.online) s.players.delete(p.id); });
}

export function startAdventure(s: Sim, now: number) {
  if (!onlineIds(s).length) return;
  dropOffline(s);
  s.totals = {};
  s.stop = 0;
  s.champion = '';
  s.won = null;
  s.phase = 'map';
  s.phaseAt = now;
  s.feed = `The Coal King is after the presents! ${GAMES.length} stops stand between the sleigh and home.`;
}

export function startTutorial(s: Sim, now: number) {
  if (s.phase !== 'map') return;
  s.phase = 'tutorial';
  s.phaseAt = now;
  s.ready = new Set();
  s.feed = `How to play ${currentGame(s).title}. Tap "I'm ready" on your phone.`;
}

export function startCountdown(s: Sim, now: number) {
  if (s.phase !== 'tutorial') return;
  s.phase = 'intro';
  s.phaseAt = now;
  s.feed = `${currentGame(s).title} starts now. Get ready!`;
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
  dropOffline(s);
  s.feed = 'Scan the code to join the next adventure.';
}

export function step(s: Sim, now: number, dt: number) {
  if (s.phase === 'tutorial') {
    // Start on our own once every connected player has tapped ready.
    const ids = onlineIds(s);
    if (ids.length > 0 && ids.every((id) => s.ready.has(id))) startCountdown(s, now);
    return;
  }
  if (s.phase === 'intro' && now - s.phaseAt >= INTRO_MS) {
    let ids = onlineIds(s);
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
  if (!inp || !inp.id || !s.players.has(inp.id)) return;
  if (s.phase === 'tutorial' && inp.t === 'ready') { s.ready.add(inp.id); return; }
  if (s.phase !== 'play') return;
  currentGame(s).input(s.state, inp, ctxOf(s, now));
}

export function snapshot(s: Sim, now: number): Snapshot {
  const def = currentGame(s);
  let timeLeft = 0;
  if (s.phase === 'intro') timeLeft = Math.ceil((INTRO_MS - (now - s.phaseAt)) / 1000);
  if (s.phase === 'play' && s.state?.endAt) timeLeft = Math.ceil((s.state.endAt - now) / 1000);
  return {
    phase: s.phase, stop: s.stop, stops: GAMES.length, gameId: def.id, title: def.title, place: def.place, how: def.how,
    steps: s.phase === 'tutorial' ? def.steps : [], ready: [...s.ready],
    timeLeft: Math.max(0, timeLeft), players: [...s.players.values()], totals: s.totals, feed: s.feed,
    view: s.phase === 'play' && s.state ? def.view(s.state, ctxOf(s, now)) : null,
    order: s.order, points: s.points, note: s.note, won: s.won, champion: s.champion,
  };
}
