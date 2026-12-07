import { clamp, shuffle } from '../game';
import { GameDef, nameOf } from './types';

const GAME_MS = 60000;
export const TEAM_NAMES = ['Red team', 'Green team'];
export const TEAM_COLORS = ['#C8323A', '#2F8F5B'];
const LINE_X = [10, 90];

const alive = (s: any, team: number) => Object.values<any>(s.f).filter((f) => f.team === team && f.hp > 0);
const hearts = (s: any, team: number) => alive(s, team).reduce((n, f) => n + f.hp, 0);

export const snowball: GameDef = {
  id: 'snowball',
  title: 'Snowball Fight',
  place: 'Frostbite Ridge',
  how: 'Two teams. Drag up and down to dodge and aim, tap THROW to fire straight across. Three hits and you are a snowman.',
  steps: [
    ['Find your team', 'Your phone says RED or GREEN. Red stands on the left of the TV and green on the right.'],
    ['Dodge and aim', 'Drag up and down to move. Your snowball flies straight across, so line up with a rival.'],
    ['Three lives', 'Tap THROW to fire. Three hits turn you into a snowman. The team with lives left wins.'],
  ],

  init(ids, ctx) {
    const f: Record<string, any> = {};
    shuffle(ids).forEach((id, i) => {
      f[id] = { team: i % 2, y: 50, ty: 50, hp: 3, cool: 0, hitAt: 0 };
    });
    // With one team empty (a solo test game), snowman bots fill in.
    [0, 1].forEach((team) => {
      if (!Object.values<any>(f).some((x) => x.team === team)) {
        ['Frosty Bot', 'Flurry Bot'].forEach((name, i) => {
          f[`bot${team}${i}`] = { team, y: 30 + i * 40, ty: 30 + i * 40, hp: 3, cool: ctx.now + 1500 + i * 700, hitAt: 0, bot: true, name, nextMove: 0 };
        });
      }
    });
    const n = Object.keys(f).length;
    Object.values<any>(f).forEach((x, i) => { x.y = x.ty = 30 + ((i + 0.5) * 60) / n; });
    return { startAt: ctx.now, endAt: ctx.now + GAME_MS, f, balls: [], seq: 0 };
  },

  step(s, dt, ctx) {
    const now = ctx.now;
    for (const id of Object.keys(s.f)) {
      const f = s.f[id];
      if (f.hp <= 0) continue;
      if (f.bot) {
        if (now >= f.nextMove) { f.nextMove = now + 900 + Math.random() * 900; f.ty = 30 + Math.random() * 60; }
        if (now >= f.cool) {
          f.cool = now + 1500 + Math.random() * 900;
          s.balls.push({ id: ++s.seq, team: f.team, owner: id, x: LINE_X[f.team], y: f.y, dir: f.team === 0 ? 1 : -1 });
        }
      }
      const d = f.ty - f.y;
      const move = 95 * dt;
      f.y = Math.abs(d) <= move ? f.ty : f.y + Math.sign(d) * move;
    }
    for (const b of s.balls) {
      b.x += b.dir * 88 * dt;
      const arrived = b.dir === 1 ? b.x >= LINE_X[1] : b.x <= LINE_X[0];
      if (!arrived) continue;
      b.gone = true;
      const target = Object.keys(s.f).find((id) => {
        const f = s.f[id];
        return f.team !== b.team && f.hp > 0 && Math.abs(f.y - b.y) < 5;
      });
      if (target) {
        const f = s.f[target];
        f.hp--;
        f.hitAt = now;
        const who = f.name || nameOf(ctx, target);
        if (f.hp <= 0) ctx.feed(`${who} is a snowman now!`);
      }
    }
    s.balls = s.balls.filter((b: any) => !b.gone);
  },

  input(s, inp, ctx) {
    const f = s.f[inp.id];
    if (!f || f.hp <= 0) return;
    if (inp.t === 'y') f.ty = clamp(30 + Number(inp.v) * 60, 30, 90);
    if (inp.t === 'throw' && ctx.now >= f.cool) {
      f.cool = ctx.now + 1400;
      s.balls.push({ id: ++s.seq, team: f.team, owner: inp.id, x: LINE_X[f.team], y: f.y, dir: f.team === 0 ? 1 : -1 });
    }
  },

  done(s, ctx) {
    return ctx.now >= s.endAt || alive(s, 0).length === 0 || alive(s, 1).length === 0;
  },

  view(s) {
    const f: Record<string, any> = {};
    Object.keys(s.f).forEach((id) => { if (!s.f[id].bot) f[id] = { team: s.f[id].team, hp: s.f[id].hp }; });
    return { f, hearts: [hearts(s, 0), hearts(s, 1)] };
  },

  result(s) {
    const h = [hearts(s, 0), hearts(s, 1)];
    const winner = h[0] === h[1] ? -1 : h[0] > h[1] ? 0 : 1;
    const ids = Object.keys(s.f).filter((id) => !s.f[id].bot);
    const points: Record<string, number> = {};
    ids.forEach((id) => {
      const f = s.f[id];
      points[id] = winner === -1 ? 6 : f.team === winner ? 10 + (f.hp > 0 ? 2 : 0) : 4;
    });
    const order = [...ids].sort((a, b) => points[b] - points[a] || s.f[b].hp - s.f[a].hp);
    return { order, points, note: winner === -1 ? 'The snowball fight is a draw!' : `${TEAM_NAMES[winner]} wins the snowball fight!`, won: null };
  },
};
