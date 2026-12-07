import { Input, Player } from '../game';

export type Ctx = { players: Map<string, Player>; now: number; feed: (text: string) => void };

export type Result = { order: string[]; points: Record<string, number>; note: string; won: boolean | null };

export interface GameDef {
  id: string;
  title: string;
  place: string;
  how: string;
  // Tutorial cards shown before the game: [heading, explanation].
  steps: [string, string][];
  init(ids: string[], ctx: Ctx): any;
  step(s: any, dt: number, ctx: Ctx): void;
  input(s: any, inp: Input, ctx: Ctx): void;
  done(s: any, ctx: Ctx): boolean;
  view(s: any, ctx: Ctx): any;
  result(s: any, ctx: Ctx): Result;
}

export const nameOf = (ctx: Ctx, id: string) => ctx.players.get(id)?.name || 'Someone';
