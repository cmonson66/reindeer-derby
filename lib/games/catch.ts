import { byScore, clamp, COLORS, rankPoints } from '../game';
import { GameDef, nameOf } from './types';

const GAME_MS = 40000;
export const CATCH_Y = 82;
// How far the sack travels when a finger slides the full width of the phone pad (1 = the whole TV).
export const CATCH_GAIN = 0.55;

export const catchGame: GameDef = {
  id: 'catch',
  title: 'Present Catch',
  place: 'Workshop Chute',
  how: 'Drag your sack left and right. Catch presents, grab gold ones for 3, and dodge the coal.',
  steps: [
    ['Find your sack', 'Your sack sits at the bottom of the TV with your name and color on it.'],
    ['Slide to move', 'Slide your finger left or right anywhere on the pad, like a trackpad. Lift and slide again to go farther.'],
    ['Catch and dodge', 'A present is 1 point and a gold present is 3. Coal costs you 2, so slide away from it.'],
  ],

  init(ids, ctx) {
    const c: Record<string, any> = {};
    ids.forEach((id, i) => {
      const x = ((i + 1) * 100) / (ids.length + 1);
      c[id] = { x, tx: x, score: 0, flash: 0, flashAt: 0 };
    });
    return { startAt: ctx.now, endAt: ctx.now + GAME_MS, c, items: [], nextSpawn: ctx.now + 600, seq: 0 };
  },

  step(s, dt, ctx) {
    const now = ctx.now;
    const ids = Object.keys(s.c);
    for (const id of ids) {
      const c = s.c[id];
      // Glide toward the target: quick when far, gentle when close, never jumpy.
      const d = c.tx - c.x;
      const move = Math.min(Math.abs(d), Math.max(Math.abs(d) * 7, 12) * dt, 110 * dt);
      c.x += Math.sign(d) * move;
    }
    if (now >= s.nextSpawn && now < s.endAt - 1800) {
      const roll = Math.random();
      const kind = roll < 0.12 ? 'gold' : roll < 0.34 ? 'coal' : 'gift';
      s.items.push({
        id: ++s.seq, x: 4 + Math.random() * 92, y: -4, vy: 34 + Math.random() * 22, kind,
        color: COLORS[Math.floor(Math.random() * COLORS.length)], checked: false,
      });
      const elapsed = now - s.startAt;
      const crowd = clamp(ids.length / 3, 1, 2.5);
      s.nextSpawn = now + Math.max(200, 560 - elapsed / 90) / crowd;
    }
    for (const it of s.items) {
      it.y += it.vy * dt;
      if (!it.checked && it.y >= CATCH_Y) {
        it.checked = true;
        let best = '';
        let bestD = 7.5;
        for (const id of ids) {
          const d = Math.abs(s.c[id].x - it.x);
          if (d < bestD) { bestD = d; best = id; }
        }
        if (best) {
          const c = s.c[best];
          const delta = it.kind === 'gold' ? 3 : it.kind === 'coal' ? -2 : 1;
          c.score = Math.max(0, c.score + delta);
          c.flash = delta;
          c.flashAt = now;
          it.caught = true;
          if (it.kind === 'gold') ctx.feed(`${nameOf(ctx, best)} caught a golden present!`);
        }
      }
    }
    s.items = s.items.filter((it: any) => !it.caught && it.y < 106);
  },

  input(s, inp) {
    const c = s.c[inp.id];
    if (c && inp.t === 'x') c.tx = clamp(Number(inp.v) * 100, 3, 97);
  },

  done(s, ctx) {
    return ctx.now >= s.endAt;
  },

  view(s) {
    const scores: Record<string, number> = {};
    const xs: Record<string, number> = {};
    Object.keys(s.c).forEach((id) => {
      scores[id] = s.c[id].score;
      xs[id] = Math.round(s.c[id].tx * 10) / 10;
    });
    return { scores, xs };
  },

  result(s, ctx) {
    const scores: Record<string, number> = {};
    Object.keys(s.c).forEach((id) => (scores[id] = s.c[id].score));
    const order = byScore(scores);
    return { order, points: rankPoints(order), note: `${nameOf(ctx, order[0])} caught the most presents.`, won: null };
  },
};
