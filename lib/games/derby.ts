import { rankPoints } from '../game';
import { GameDef, nameOf } from './types';

export const FINISH = 100;
export const DIGS_NEEDED = 4;
const RACE_MS = 45000;
const STRIDE = 0.9;
const KID_BONUS = 1.4;

function ranked(s: any): any[] {
  return [...s.racers].sort((a: any, b: any) => {
    if (a.finishedAt && b.finishedAt) return a.finishedAt - b.finishedAt;
    if (a.finishedAt) return -1;
    if (b.finishedAt) return 1;
    return b.pos - a.pos;
  });
}

export const derby: GameDef = {
  id: 'derby',
  title: 'Reindeer Derby',
  place: 'North Pole Stables',
  how: 'Alternate the LEFT and RIGHT hoof to run. Swipe up to dig out of snowdrifts. Hands off on the ice.',
  steps: [
    ['Run', 'Tap the LEFT and RIGHT hoof, one after the other. The glowing hoof is next. The wrong hoof makes you stumble.'],
    ['Snowdrift', 'When you hit a snowdrift, swipe UP on your phone four times to dig out.'],
    ['Ice patch', 'On ice, take your hands off for two seconds. Tapping makes you spin out.'],
    ['Power-ups', 'If a carrot or a lump of coal shows up on your phone, tap it. A carrot jumps you ahead. Coal freezes the leader.'],
  ],

  init(ids, ctx) {
    return {
      startAt: ctx.now,
      endAt: ctx.now + RACE_MS,
      flags: { c1: false, c2: false, k: false },
      racers: ids.map((id) => ({
        id, pos: 0, status: 'run', until: 0, digs: 0, power: '', finishedAt: 0,
        drift: 22 + Math.random() * 22, ice: 58 + Math.random() * 22, driftDone: false, iceDone: false,
        badge: '', badgeUntil: 0, lastMsg: ctx.now,
      })),
    };
  },

  step(s, dt, ctx) {
    const now = ctx.now;
    const elapsed = now - s.startAt;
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
        ctx.feed(`${nameOf(ctx, r.id)} hit a snowdrift!`);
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
        ctx.feed(`${nameOf(ctx, r.id)} crosses the line!`);
      }
    }
    const active = s.racers.filter((r: any) => r.status !== 'done').sort((a: any, b: any) => b.pos - a.pos);
    if (s.racers.length >= 2 && active.length >= 2) {
      const giveCarrot = () => {
        const last = [...active].reverse().find((r: any) => !r.power);
        if (last) {
          last.power = 'carrot';
          ctx.feed(`Carrot boost for ${nameOf(ctx, last.id)}!`);
        }
      };
      if (!s.flags.c1 && elapsed > 8000) { s.flags.c1 = true; giveCarrot(); }
      if (!s.flags.c2 && elapsed > 22000) { s.flags.c2 = true; giveCarrot(); }
      if (!s.flags.k && elapsed > 14000) {
        s.flags.k = true;
        const pool = active.slice(1).filter((r: any) => !r.power);
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if (pick) {
          pick.power = 'coal';
          ctx.feed(`${nameOf(ctx, pick.id)} found a lump of coal!`);
        }
      }
    }
  },

  input(s, inp, ctx) {
    const now = ctx.now;
    const r = s.racers.find((x: any) => x.id === inp.id);
    if (!r || r.status === 'done') return;
    if (inp.t === 'run') {
      // Cap strides at 12 per second so auto-tappers cannot win.
      const allowed = Math.max(1, Math.ceil(((now - r.lastMsg) / 1000) * 12));
      const strides = Math.min(Math.max(0, Math.floor(inp.n || 0)), allowed);
      r.lastMsg = now;
      if (strides > 0) {
        if (r.status === 'run') {
          r.pos += strides * STRIDE * (ctx.players.get(r.id)?.kid ? KID_BONUS : 1);
        } else if (r.status === 'ice' && r.until - now < 1500) {
          // The first half second on the ice is a grace period for taps already in flight.
          r.status = 'spin';
          r.until = now + 1500;
          r.pos = Math.max(0, r.pos - 2);
          ctx.feed(`${nameOf(ctx, r.id)} spun out on the ice!`);
        }
      }
      const digs = Math.floor(Number(inp.v) || 0);
      if (digs > 0 && r.status === 'drift') {
        r.digs += Math.min(digs, 3);
        if (r.digs >= DIGS_NEEDED) {
          r.status = 'run';
          r.driftDone = true;
        }
      }
    }
    if (inp.t === 'use' && inp.v && inp.v === r.power) {
      if (inp.v === 'carrot') {
        r.pos = Math.min(FINISH, r.pos + 8);
        r.power = '';
        r.badge = 'Carrot boost';
        r.badgeUntil = now + 1500;
        ctx.feed(`${nameOf(ctx, r.id)} used a carrot boost!`);
      } else if (inp.v === 'coal') {
        const target = s.racers
          .filter((x: any) => x.id !== r.id && x.status === 'run')
          .sort((a: any, b: any) => b.pos - a.pos)[0];
        if (target) {
          target.status = 'frozen';
          target.until = now + 2000;
          r.power = '';
          ctx.feed(`${nameOf(ctx, r.id)} threw coal and froze ${nameOf(ctx, target.id)}!`);
        }
      }
    }
  },

  done(s, ctx) {
    return ctx.now >= s.endAt || s.racers.every((r: any) => r.status === 'done');
  },

  view(s) {
    const order = ranked(s);
    return {
      racers: s.racers.map((r: any) => ({
        id: r.id, pos: Math.round(r.pos * 10) / 10, status: r.status, power: r.power, digs: r.digs,
        place: order.findIndex((o: any) => o.id === r.id) + 1,
      })),
    };
  },

  result(s, ctx) {
    const order = ranked(s).map((r: any) => r.id);
    return { order, points: rankPoints(order), note: `${nameOf(ctx, order[0])} wins the derby!`, won: null };
  },
};
