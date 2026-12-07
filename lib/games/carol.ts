import { byScore, clamp, rankPoints } from '../game';
import { GameDef, nameOf } from './types';

// Jingle Bells (James Lord Pierpont, 1857, public domain). [note, beats]
const C = 261.63, D = 293.66, E = 329.63, F = 349.23, G = 392.0;
const SCORE: [number, number][] = [
  [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4],
  [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5], [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [G, 2],
  [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4],
  [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5], [G, 1], [G, 1], [F, 1], [D, 1], [C, 4],
];
const BEAT_MS = 420;
export const CAROL_LEAD_MS = 3000;

export type CarolNote = { t: number; f: number; lane: 0 | 1 };

// Lane 0 (left bell) plays the low notes, lane 1 (right bell) the high ones.
export const CAROL_NOTES: CarolNote[] = (() => {
  const out: CarolNote[] = [];
  let beat = 0;
  for (const [f, beats] of SCORE) {
    out.push({ t: Math.round(beat * BEAT_MS), f, lane: f >= F ? 1 : 0 });
    beat += beats;
  }
  return out;
})();

export const CAROL_SONG_MS = SCORE.reduce((n, [, b]) => n + b, 0) * BEAT_MS;
const MAX_PTS = CAROL_NOTES.length * 3;

export const carol: GameDef = {
  id: 'carol',
  title: 'Carol Clash',
  place: 'Carol Square',
  how: 'Your phone becomes sleigh bells. Tap the LEFT or RIGHT bell as each note reaches the line to play Jingle Bells.',
  steps: [
    ['Eyes on your phone', "Gold notes fall down two lanes toward a gold line. Turn your phone's sound on."],
    ['Ring the bell', 'Tap LEFT or RIGHT as each note touches the line. Your phone plays the tune.'],
    ['Keep the streak', 'Perfect timing scores 3 and close scores 1. Tapping with no note breaks your streak.'],
  ],

  init(ids, ctx) {
    const p: Record<string, any> = {};
    ids.forEach((id) => (p[id] = { pts: 0, combo: 0, best: 0 }));
    return { startAt: ctx.now, endAt: ctx.now + CAROL_LEAD_MS + CAROL_SONG_MS + 2500, p, cheered: false };
  },

  step(s, _dt, ctx) {
    if (!s.cheered && ctx.now - s.startAt > CAROL_LEAD_MS + CAROL_SONG_MS / 2) {
      s.cheered = true;
      const lead = byScore(Object.fromEntries(Object.keys(s.p).map((id) => [id, s.p[id].pts])))[0];
      if (lead) ctx.feed(`${nameOf(ctx, lead)} is leading the choir!`);
    }
  },

  // Timing is judged on each phone, because TV casting delay would ruin a rhythm game.
  input(s, inp) {
    const p = s.p[inp.id];
    if (!p || inp.t !== 'score' || !inp.v) return;
    p.pts = clamp(Math.floor(Number(inp.v.pts) || 0), p.pts, MAX_PTS);
    p.combo = clamp(Math.floor(Number(inp.v.combo) || 0), 0, CAROL_NOTES.length);
    p.best = Math.max(p.best, p.combo);
  },

  done(s, ctx) {
    return ctx.now >= s.endAt;
  },

  view(s) {
    const scores: Record<string, number> = {};
    Object.keys(s.p).forEach((id) => (scores[id] = s.p[id].pts));
    return { scores };
  },

  result(s, ctx) {
    const scores: Record<string, number> = {};
    Object.keys(s.p).forEach((id) => (scores[id] = s.p[id].pts));
    const order = byScore(scores);
    return { order, points: rankPoints(order), note: `${nameOf(ctx, order[0])} rang the bells best.`, won: null };
  },
};
