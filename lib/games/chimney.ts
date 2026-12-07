import { byScore, rankPoints, shuffle } from '../game';
import { GameDef, nameOf } from './types';

const GAME_MS = 40000;
export const ROOF_Y = 56;
export const SLEIGH_Y = 14;
const WIDTHS = [4, 7, 10, 7, 4];

const pointsFor = (w: number) => (w <= 5 ? 3 : w <= 8 ? 2 : 1);

export const chimney: GameDef = {
  id: 'chimney',
  title: 'Chimney Drop',
  place: 'Rooftop Run',
  how: 'Tap DROP as the sleigh flies over. Presents keep moving as they fall. Narrow chimneys score 3.',
  steps: [
    ['Watch the sleigh', 'The sleigh flies back and forth over five houses.'],
    ['Tap DROP', 'Your present falls and keeps drifting the way the sleigh was moving, so drop a little early.'],
    ['Aim small', 'Each house shows its score. Wide chimneys are 1, medium 2, narrow 3. You reload after one second.'],
  ],

  init(ids, ctx) {
    const widths = shuffle(WIDTHS);
    const p: Record<string, any> = {};
    ids.forEach((id) => (p[id] = { score: 0, cool: 0, last: 0, lastAt: 0, drops: 0 }));
    return {
      startAt: ctx.now, endAt: ctx.now + GAME_MS, p, drops: [], seq: 0,
      sleigh: 10, dir: 1, speed: 34, nextShuffle: ctx.now + 13000,
      houses: [12, 31, 50, 69, 88].map((x, i) => ({ x, w: widths[i] })),
    };
  },

  step(s, dt, ctx) {
    const now = ctx.now;
    s.sleigh += s.dir * s.speed * dt;
    if (s.sleigh >= 96 || s.sleigh <= 4) {
      s.sleigh = s.sleigh >= 96 ? 96 : 4;
      s.dir *= -1;
      s.speed = 28 + Math.random() * 24;
    }
    if (now >= s.nextShuffle) {
      s.nextShuffle = now + 13000;
      const widths = shuffle(WIDTHS);
      s.houses.forEach((h: any, i: number) => (h.w = widths[i]));
      ctx.feed('The chimneys changed size!');
    }
    for (const d of s.drops) {
      d.y += 58 * dt;
      d.x += d.vx * dt;
      if (d.y >= ROOF_Y) {
        d.landed = true;
        const p = s.p[d.owner];
        const house = s.houses.find((h: any) => Math.abs(h.x - d.x) <= h.w / 2);
        const pts = house ? pointsFor(house.w) : 0;
        if (p) {
          p.score += pts;
          p.last = pts;
          p.lastAt = now;
        }
        if (pts === 3) ctx.feed(`${nameOf(ctx, d.owner)} nailed a narrow chimney!`);
      }
    }
    s.drops = s.drops.filter((d: any) => !d.landed);
  },

  input(s, inp, ctx) {
    const p = s.p[inp.id];
    if (!p || inp.t !== 'drop' || ctx.now < p.cool) return;
    p.cool = ctx.now + 1000;
    p.drops++;
    s.drops.push({ id: ++s.seq, owner: inp.id, x: s.sleigh, y: SLEIGH_Y + 6, vx: s.dir * s.speed * 0.5 });
  },

  done(s, ctx) {
    return ctx.now >= s.endAt;
  },

  view(s) {
    const scores: Record<string, number> = {};
    const last: Record<string, any> = {};
    Object.keys(s.p).forEach((id) => {
      scores[id] = s.p[id].score;
      last[id] = { pts: s.p[id].last, n: s.p[id].drops, at: s.p[id].lastAt };
    });
    return { scores, last };
  },

  result(s, ctx) {
    const scores: Record<string, number> = {};
    Object.keys(s.p).forEach((id) => (scores[id] = s.p[id].score));
    const order = byScore(scores);
    return { order, points: rankPoints(order), note: `${nameOf(ctx, order[0])} delivered the most presents.`, won: null };
  },
};
