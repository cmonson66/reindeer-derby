import { byScore, rankPoints } from '../game';
import { GameDef, nameOf } from './types';

export const WRAP_ITEMS = [
  { name: 'Paper', color: '#C8323A' },
  { name: 'Ribbon', color: '#B7791F' },
  { name: 'Bow', color: '#2F8F5B' },
  { name: 'Tag', color: '#2F6FE0' },
];
const ROUNDS = 5;

function startRound(s: any, now: number) {
  const len = 2 + s.round;
  s.seq = Array.from({ length: len }, () => Math.floor(Math.random() * 4));
  s.stage = 'show';
  s.stageEnd = now + 1600 + 650 * len;
  s.first = true;
  Object.keys(s.p).forEach((id) => { s.p[id].i = 0; s.p[id].ok = null; });
}

export const wrap: GameDef = {
  id: 'wrap',
  title: 'Wrap Race',
  place: 'The Wrapping Room',
  how: 'Watch the TV and memorize the wrapping order. When it hides, tap the same order on your phone. It gets longer every round.',
  steps: [
    ['Watch the TV', 'A row of wrapping steps appears: Paper, Ribbon, Bow, Tag. Memorize the order.'],
    ['Tap it back', 'When the row hides, tap the same order on your phone. One wrong tap and you sit out that round.'],
    ['Five rounds', 'Each round adds one more step. Finishing first earns a bonus.'],
  ],

  init(ids, ctx) {
    const p: Record<string, any> = {};
    ids.forEach((id) => (p[id] = { i: 0, ok: null, score: 0 }));
    const s: any = { startAt: ctx.now, endAt: 0, p, round: 1, rounds: ROUNDS, seq: [], stage: 'show', stageEnd: 0, first: true, over: false };
    startRound(s, ctx.now);
    return s;
  },

  step(s, _dt, ctx) {
    const now = ctx.now;
    s.endAt = s.stageEnd;
    const everyoneDone = Object.values<any>(s.p).every((p) => p.ok !== null);
    if (s.stage === 'show' && now >= s.stageEnd) {
      s.stage = 'enter';
      s.stageEnd = now + 5000 + 900 * s.seq.length;
    } else if (s.stage === 'enter' && (now >= s.stageEnd || everyoneDone)) {
      s.stage = 'reveal';
      s.stageEnd = now + 2800;
      Object.values<any>(s.p).forEach((p) => { if (p.ok === null) p.ok = false; });
    } else if (s.stage === 'reveal' && now >= s.stageEnd) {
      if (s.round >= ROUNDS) s.over = true;
      else { s.round++; startRound(s, now); }
    }
  },

  input(s, inp, ctx) {
    const p = s.p[inp.id];
    if (!p || inp.t !== 'seq' || s.stage !== 'enter' || p.ok !== null) return;
    if (Number(inp.v) === s.seq[p.i]) {
      p.i++;
      if (p.i >= s.seq.length) {
        p.ok = true;
        p.score += 2 + s.round + (s.first ? 2 : 0);
        if (s.first) ctx.feed(`${nameOf(ctx, inp.id)} wrapped it first!`);
        s.first = false;
      }
    } else {
      p.ok = false;
    }
  },

  done(s) {
    return s.over;
  },

  view(s) {
    const p: Record<string, any> = {};
    const scores: Record<string, number> = {};
    Object.keys(s.p).forEach((id) => {
      p[id] = { i: s.p[id].i, ok: s.p[id].ok };
      scores[id] = s.p[id].score;
    });
    return { stage: s.stage, round: s.round, rounds: ROUNDS, len: s.seq.length, p, scores };
  },

  result(s, ctx) {
    const scores: Record<string, number> = {};
    Object.keys(s.p).forEach((id) => (scores[id] = s.p[id].score));
    const order = byScore(scores);
    return { order, points: rankPoints(order), note: `${nameOf(ctx, order[0])} has the sharpest memory.`, won: null };
  },
};
