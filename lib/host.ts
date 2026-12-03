import {
  COUNTDOWN_MS, DIGS_NEEDED, FINISH, Input, KID_BONUS, Phase, Player, Power, RACE_MS, RacerView,
  Snapshot, Status, STRIDE, makeHeats, shuffle,
} from './game';

export type SimRacer = {
  id: string;
  pos: number;
  status: Status;
  until: number;
  digs: number;
  power: Power;
  finishedAt: number;
  drift: number;
  ice: number;
  driftDone: boolean;
  iceDone: boolean;
  badge: string;
  badgeUntil: number;
  lastMsg: number;
};

export type Sim = {
  phase: Phase;
  players: Map<string, Player>;
  canes: Record<string, number>;
  heats: string[][];
  heatIdx: number;
  round: number;
  advancers: string[];
  racers: SimRacer[];
  phaseAt: number;
  bets: Record<string, string>;
  feed: string;
  champion: string;
  order: string[];
  flags: { c1: boolean; c2: boolean; g: boolean };
};

export function newSim(): Sim {
  return {
    phase: 'lobby', players: new Map(), canes: {}, heats: [], heatIdx: 0, round: 1, advancers: [],
    racers: [], phaseAt: 0, bets: {}, feed: 'Scan the code to join the race.', champion: '', order: [],
    flags: { c1: false, c2: false, g: false },
  };
}

export const isFinal = (s: Sim) => s.heats.length === 1;

const nameOf = (s: Sim, id: string) => s.players.get(id)?.name || 'Someone';

export function heatLabel(s: Sim): string {
  if (!s.heats.length) return 'Lobby';
  if (isFinal(s)) return 'Final';
  return `Round ${s.round} · Heat ${s.heatIdx + 1} of ${s.heats.length}`;
}

export function startTournament(s: Sim, now: number) {
  const ids = shuffle([...s.players.values()].filter((p) => p.online).map((p) => p.id));
  if (!ids.length) return;
  s.heats = makeHeats(ids);
  s.heatIdx = 0;
  s.round = 1;
  s.advancers = [];
  s.champion = '';
  beginHeat(s, now);
}

export function beginHeat(s: Sim, now: number) {
  s.racers = s.heats[s.heatIdx].map((id) => ({
    id, pos: 0, status: 'run' as Status, until: 0, digs: 0, power: '' as Power, finishedAt: 0,
    drift: 22 + Math.random() * 22, ice: 58 + Math.random() * 22, driftDone: false, iceDone: false,
    badge: '', badgeUntil: 0, lastMsg: now,
  }));
  s.bets = {};
  s.order = [];
  s.flags = { c1: false, c2: false, g: false };
  s.phase = 'countdown';
  s.phaseAt = now;
  s.feed = 'Spectators: pick a winner on your phone to win candy canes.';
}

export function nextHeat(s: Sim, now: number) {
  if (s.phase !== 'results') return;
  if (s.heatIdx < s.heats.length - 1) {
    s.heatIdx++;
  } else {
    s.heats = makeHeats(shuffle(s.advancers));
    s.advancers = [];
    s.heatIdx = 0;
    s.round++;
  }
  beginHeat(s, now);
}

export function backToLobby(s: Sim) {
  s.phase = 'lobby';
  s.heats = [];
  s.racers = [];
  s.order = [];
  s.feed = 'Scan the code to join the next tournament.';
}

function ranked(s: Sim): SimRacer[] {
  return [...s.racers].sort((a, b) => {
    if (a.finishedAt && b.finishedAt) return a.finishedAt - b.finishedAt;
    if (a.finishedAt) return -1;
    if (b.finishedAt) return 1;
    return b.pos - a.pos;
  });
}

function finishHeat(s: Sim) {
  const order = ranked(s).map((r) => r.id);
  s.order = order;
  const add = (id: string | undefined, n: number) => {
    if (id) s.canes[id] = (s.canes[id] || 0) + n;
  };
  add(order[0], 5);
  add(order[1], 2);
  Object.entries(s.bets).forEach(([voter, pick]) => {
    if (pick === order[0]) add(voter, 3);
  });
  if (isFinal(s)) {
    s.champion = order[0];
    s.phase = 'champion';
    s.feed = `${nameOf(s, order[0])} wins the Reindeer Derby!`;
  } else {
    s.advancers.push(...order.slice(0, 2));
    s.phase = 'results';
    s.feed = `${nameOf(s, order[0])} takes the heat. Top 2 advance.`;
  }
}

export function step(s: Sim, now: number, dt: number) {
  if (s.phase === 'countdown') {
    if (now - s.phaseAt >= COUNTDOWN_MS) {
      s.phase = 'race';
      s.phaseAt = now;
      s.racers.forEach((r) => (r.lastMsg = now));
      s.feed = "And they're off!";
    }
    return;
  }
  if (s.phase !== 'race') return;
  const elapsed = now - s.phaseAt;

  for (const r of s.racers) {
    if (r.status === 'done') continue;
    if ((r.status === 'frozen' || r.status === 'spin') && now >= r.until) r.status = 'run';
    if (r.status === 'ice') {
      r.pos += 3 * dt;
      if (now >= r.until) r.status = 'run';
    }
    if (r.status === 'run' && !r.driftDone && r.pos >= r.drift) {
      r.status = 'drift';
      r.digs = 0;
      r.pos = r.drift;
      s.feed = `${nameOf(s, r.id)} hit a snowdrift!`;
    }
    if (r.status === 'run' && !r.iceDone && r.pos >= r.ice) {
      r.status = 'ice';
      r.iceDone = true;
      r.until = now + 2000;
    }
    if (r.pos >= FINISH) {
      r.pos = FINISH;
      r.status = 'done';
      r.finishedAt = now;
      r.power = '';
    }
  }

  const active = s.racers.filter((r) => r.status !== 'done').sort((a, b) => b.pos - a.pos);
  if (s.racers.length >= 2 && active.length >= 2) {
    const giveCarrot = () => {
      const last = [...active].reverse().find((r) => !r.power);
      if (last) {
        last.power = 'carrot';
        s.feed = `Carrot boost for ${nameOf(s, last.id)}!`;
      }
    };
    if (!s.flags.c1 && elapsed > 8000) { s.flags.c1 = true; giveCarrot(); }
    if (!s.flags.c2 && elapsed > 22000) { s.flags.c2 = true; giveCarrot(); }
    if (!s.flags.g && elapsed > 14000) {
      s.flags.g = true;
      const pool = active.slice(1).filter((r) => !r.power);
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick) {
        pick.power = 'grinch';
        s.feed = `${nameOf(s, pick.id)} drew the Grinch card!`;
      }
    }
  }

  if (active.length === 0 || elapsed >= RACE_MS) finishHeat(s);
}

export function onInput(s: Sim, inp: Input, now: number) {
  if (!inp || !inp.id) return;
  if (inp.bet && s.phase === 'countdown') {
    const isRacer = s.racers.some((r) => r.id === inp.id);
    if (!isRacer && s.players.has(inp.id) && s.racers.some((r) => r.id === inp.bet)) s.bets[inp.id] = inp.bet;
    return;
  }
  if (s.phase !== 'race') return;
  const r = s.racers.find((x) => x.id === inp.id);
  if (!r || r.status === 'done') return;

  // Cap strides at 12 per second so auto-tappers cannot win.
  const allowed = Math.max(1, Math.ceil(((now - r.lastMsg) / 1000) * 12));
  const strides = Math.min(Math.max(0, Math.floor(inp.strides || 0)), allowed);
  r.lastMsg = now;

  if (strides > 0) {
    if (r.status === 'run') {
      r.pos += strides * STRIDE * (s.players.get(r.id)?.kid ? KID_BONUS : 1);
    } else if (r.status === 'ice' && r.until - now < 1500) {
      // The first half second on the ice is a grace period for taps already in flight.
      r.status = 'spin';
      r.until = now + 1500;
      r.pos = Math.max(0, r.pos - 2);
      s.feed = `${nameOf(s, r.id)} spun out on the ice!`;
    }
  }

  if (inp.digs && r.status === 'drift') {
    r.digs += Math.min(Math.floor(inp.digs), 3);
    if (r.digs >= DIGS_NEEDED) {
      r.status = 'run';
      r.driftDone = true;
    }
  }

  if (inp.use && inp.use === r.power) {
    if (inp.use === 'carrot') {
      r.pos = Math.min(FINISH, r.pos + 8);
      r.power = '';
      r.badge = 'Carrot boost';
      r.badgeUntil = now + 1500;
      s.feed = `${nameOf(s, r.id)} used a carrot boost!`;
    } else if (inp.use === 'grinch') {
      const target = s.racers
        .filter((x) => x.id !== r.id && x.status === 'run')
        .sort((a, b) => b.pos - a.pos)[0];
      if (target) {
        target.status = 'frozen';
        target.until = now + 2000;
        r.power = '';
        s.feed = `Grinch card: ${nameOf(s, r.id)} froze ${nameOf(s, target.id)}!`;
      }
    }
  }
}

export function snapshot(s: Sim, now: number): Snapshot {
  const order = ranked(s);
  const racers: RacerView[] = s.racers.map((r) => ({
    id: r.id, pos: Math.round(r.pos * 10) / 10, status: r.status, power: r.power,
    place: order.findIndex((o) => o.id === r.id) + 1, digs: r.digs,
  }));
  const bets: Record<string, number> = {};
  Object.values(s.bets).forEach((pick) => (bets[pick] = (bets[pick] || 0) + 1));
  let timeLeft = 0;
  if (s.phase === 'countdown') timeLeft = Math.ceil((COUNTDOWN_MS - (now - s.phaseAt)) / 1000);
  if (s.phase === 'race') timeLeft = Math.ceil((RACE_MS - (now - s.phaseAt)) / 1000);
  return {
    phase: s.phase, label: heatLabel(s), isFinal: isFinal(s), timeLeft: Math.max(0, timeLeft), racers,
    order: s.order, players: [...s.players.values()], canes: s.canes, bets, feed: s.feed, champion: s.champion,
  };
}
