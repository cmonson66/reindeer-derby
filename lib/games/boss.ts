import { byScore } from '../game';
import { GameDef, nameOf } from './types';

const MARCH_SECONDS = 58;
const HP_PER_PLAYER = 75;

export const boss: GameDef = {
  id: 'boss',
  title: 'Coal King Showdown',
  place: 'Home',
  how: 'Work together! Tap THROW when the meter is in the green to hit the Coal King before he reaches the tree. Hold your fire when his shield is up.',
  steps: [
    ['One team', "Everyone is on the same side. Empty the Coal King's health bar before he walks to the tree."],
    ['Hit the green', 'A marker slides across your meter. Tap THROW when it is in the green. The bright center does double damage.'],
    ['Watch his shield', 'When the TV says SHIELD UP, stop throwing. Hitting the shield makes him lunge forward.'],
  ],

  init(ids, ctx) {
    const dmg: Record<string, number> = {};
    const last: Record<string, number> = {};
    ids.forEach((id) => { dmg[id] = 0; last[id] = 0; });
    const maxHp = Math.max(1, ids.length) * HP_PER_PLAYER;
    return {
      startAt: ctx.now, endAt: ctx.now + MARCH_SECONDS * 1000, dmg, last, hp: maxHp, maxHp, dist: 100,
      shieldUntil: 0, nextShield: ctx.now + 9000, hitAt: 0, lungeAt: 0, half: false,
    };
  },

  step(s, dt, ctx) {
    const now = ctx.now;
    s.dist -= (100 / MARCH_SECONDS) * dt;
    s.endAt = now + Math.max(0, (s.dist / 100) * MARCH_SECONDS * 1000);
    if (now >= s.nextShield) {
      s.shieldUntil = now + 3000;
      s.nextShield = now + 9000 + Math.random() * 4000;
      ctx.feed('The Coal King raised his shield. Hold your fire!');
    }
    if (!s.half && s.hp <= s.maxHp / 2) {
      s.half = true;
      ctx.feed('The Coal King is cracking! Keep throwing!');
    }
  },

  input(s, inp, ctx) {
    const now = ctx.now;
    if (inp.t !== 'hit' || !(inp.id in s.dmg) || now - s.last[inp.id] < 400) return;
    s.last[inp.id] = now;
    const power = Number(inp.v) >= 4 ? 4 : 2;
    if (now < s.shieldUntil) {
      // Hitting the shield makes him lunge toward the tree.
      s.dist -= 1.5;
      s.lungeAt = now;
      return;
    }
    s.hp = Math.max(0, s.hp - power);
    s.dmg[inp.id] += power;
    s.dist = Math.min(100, s.dist + 0.12 * power);
    s.hitAt = now;
  },

  done(s) {
    return s.hp <= 0 || s.dist <= 0;
  },

  view(s, ctx) {
    return { hp: s.hp, maxHp: s.maxHp, dist: Math.round(s.dist), shield: ctx.now < s.shieldUntil, scores: s.dmg };
  },

  result(s, ctx) {
    const won = s.hp <= 0;
    const order = byScore(s.dmg);
    const points: Record<string, number> = {};
    order.forEach((id, i) => (points[id] = won ? 10 + (i === 0 ? 5 : 0) : 3));
    const mvp = nameOf(ctx, order[0]);
    return {
      order, points, won,
      note: won ? `Christmas is saved! ${mvp} landed the most hits.` : 'The Coal King reached the tree. The presents are coal this year!',
    };
  },
};
