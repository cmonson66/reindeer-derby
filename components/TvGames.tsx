import { Player } from '@/lib/game';
import { FINISH } from '@/lib/games/derby';
import { CATCH_Y } from '@/lib/games/catch';
import { ROOF_Y, SLEIGH_Y } from '@/lib/games/chimney';
import { TEAM_COLORS, TEAM_NAMES } from '@/lib/games/snowball';
import { WRAP_ITEMS } from '@/lib/games/wrap';
import Deer from './Deer';
import { CoalKing, Coal, House, Kid, Present, Sack, Sleigh, Snowball, Tree } from './Sprites';

type Props = { s: any; players: Map<string, Player>; now: number };

// Game fields use 0..100 units. These map them onto the 1280x720 stage.
const fx = (x: number) => 60 + x * 11.6;
const fy = (y: number) => 100 + y * 5.6;

function Board({ scores, players, unit = '' }: { scores: Record<string, number>; players: Map<string, Player>; unit?: string }) {
  const ids = Object.keys(scores).sort((a, b) => scores[b] - scores[a]).slice(0, 8);
  return (
    <div style={{ position: 'absolute', left: 20, right: 20, top: 98, display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
      {ids.map((id) => (
        <span className="chip dark" key={id}>
          <span className="dot" style={{ background: players.get(id)?.color }} />
          {players.get(id)?.name} <b className="gold">{scores[id]}{unit}</b>
        </span>
      ))}
    </div>
  );
}

function DerbyTV({ s, players, now }: Props) {
  const n = s.racers.length;
  const laneH = Math.min(80, 400 / Math.max(1, n));
  const deerW = Math.max(84, Math.min(132, laneH * 1.65));
  const track = 1010 - deerW;
  const order = [...s.racers].sort((a: any, b: any) => (a.finishedAt && b.finishedAt ? a.finishedAt - b.finishedAt : a.finishedAt ? -1 : b.finishedAt ? 1 : b.pos - a.pos));
  const badgeFor = (r: any) =>
    r.status === 'frozen' ? 'Frozen' : r.status === 'drift' ? 'Digging out' : r.status === 'spin' ? 'Spinning' : r.status === 'ice' ? 'On ice'
      : r.status === 'done' ? 'Finished' : now < r.badgeUntil ? r.badge : r.power === 'carrot' ? 'Has a carrot' : r.power === 'coal' ? 'Has coal' : '';
  return (
    <div className="lanes">
      {s.racers.map((r: any) => {
        const p = players.get(r.id);
        const badge = badgeFor(r);
        const cls = r.status === 'run' ? 'bob' : r.status === 'spin' ? 'spin' : r.status === 'frozen' ? 'frozen' : '';
        const plateH = Math.min(44, laneH - 6);
        return (
          <div className="lane" key={r.id} style={{ height: laneH }}>
            {!r.driftDone && <div className="drift" style={{ left: 180 + deerW - 12 + (r.drift / FINISH) * track, height: Math.min(54, laneH * 0.7) }} />}
            <div className="ice" style={{ left: 200 + (r.ice / FINISH) * track, bottom: Math.min(10, laneH * 0.12) }} />
            <div className="plate" style={{ height: plateH, top: (laneH - plateH) / 2 }}>
              <div className="num cond" style={{ background: p?.color }}>{order.findIndex((o: any) => o.id === r.id) + 1}</div>
              <div className="cond" style={{ fontSize: plateH > 36 ? 21 : 17, lineHeight: 1, textTransform: 'uppercase' }}>{p?.name}</div>
            </div>
            <div className="runner" style={{ left: 180 + (r.pos / FINISH) * track, width: deerW }}>
              {badge && <div className="badge">{badge}</div>}
              <Deer color={p?.color || '#C8323A'} width={deerW} className={cls} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CatchTV({ s, players, now }: Props) {
  return (
    <>
      {s.items.map((it: any) => (
        <div key={it.id} style={{ position: 'absolute', left: fx(it.x) - 18, top: fy(it.y) - 18 }}>
          {it.kind === 'coal' ? <Coal /> : <Present color={it.kind === 'gold' ? '#F5C451' : it.color} size={it.kind === 'gold' ? 42 : 36} />}
        </div>
      ))}
      {Object.keys(s.c).map((id) => {
        const c = s.c[id];
        const p = players.get(id);
        const flashing = now - c.flashAt < 700;
        return (
          <div key={id} style={{ position: 'absolute', left: fx(c.x) - 34, top: fy(CATCH_Y) - 8, width: 68, textAlign: 'center' }}>
            {flashing && (
              <div className="cond" style={{ position: 'absolute', left: 0, right: 0, top: -30, fontSize: 26, color: c.flash < 0 ? '#C8323A' : '#17603B' }}>
                {c.flash > 0 ? '+' + c.flash : c.flash}
              </div>
            )}
            <Sack color={p?.color || '#C8323A'} />
            <div className="tag">{p?.name} · {c.score}</div>
          </div>
        );
      })}
    </>
  );
}

function ChimneyTV({ s, players }: Props) {
  const scores: Record<string, number> = {};
  Object.keys(s.p).forEach((id) => (scores[id] = s.p[id].score));
  return (
    <>
      <Board scores={scores} players={players} />
      {s.houses.map((h: any, i: number) => (
        <div key={i} style={{ position: 'absolute', left: fx(h.x) - 110, top: fy(ROOF_Y) }}>
          <House chimney={h.w * 11.6} points={h.w <= 5 ? 3 : h.w <= 8 ? 2 : 1} />
        </div>
      ))}
      <div style={{ position: 'absolute', left: fx(s.sleigh) - 85, top: fy(SLEIGH_Y) - 50, transform: s.dir === 1 ? 'scaleX(-1)' : 'none' }}>
        <Sleigh />
      </div>
      {s.drops.map((d: any) => (
        <div key={d.id} style={{ position: 'absolute', left: fx(d.x) - 14, top: fy(d.y) - 14 }}>
          <Present color={players.get(d.owner)?.color} size={28} />
        </div>
      ))}
    </>
  );
}

function SnowballTV({ s, players, now }: Props) {
  return (
    <>
      {[0, 1].map((team) => (
        <div key={team} className="cond" style={{ position: 'absolute', top: 100, [team === 0 ? 'left' : 'right']: 40, fontSize: 30, padding: '2px 14px', borderRadius: 8, background: TEAM_COLORS[team] }}>
          {TEAM_NAMES[team].toUpperCase()}
        </div>
      ))}
      <div style={{ position: 'absolute', left: 639, top: 250, bottom: 70, width: 2, background: 'rgba(60,90,140,.35)' }} />
      {Object.keys(s.f).map((id) => {
        const f = s.f[id];
        const p = players.get(id);
        const x = f.team === 0 ? fx(10) : fx(90);
        return (
          <div key={id} style={{ position: 'absolute', left: x - 42, top: fy(f.y) - 42, width: 84, textAlign: 'center' }}>
            <Kid size={84} color={TEAM_COLORS[f.team]} out={f.hp <= 0} hurt={now - f.hitAt < 300} />
            <div className="tag" style={{ borderBottom: `3px solid ${p?.color || '#fff'}` }}>
              {f.name || p?.name} {'●'.repeat(Math.max(0, f.hp))}
            </div>
          </div>
        );
      })}
      {s.balls.map((b: any) => (
        <div key={b.id} style={{ position: 'absolute', left: fx(b.x) - 9, top: fy(b.y) - 9 }}><Snowball /></div>
      ))}
    </>
  );
}

function WrapTV({ s, players }: Props) {
  const scores: Record<string, number> = {};
  Object.keys(s.p).forEach((id) => (scores[id] = s.p[id].score));
  const hidden = s.stage === 'enter';
  return (
    <>
      <Board scores={scores} players={players} />
      <div className="overlay" style={{ paddingTop: 60 }}>
        <div className="glass panel" style={{ minWidth: 620 }}>
          <div className="muted" style={{ fontWeight: 700, letterSpacing: 2 }}>
            ROUND {s.round} OF {s.rounds} · {s.stage === 'show' ? 'MEMORIZE THE ORDER' : s.stage === 'enter' ? 'NOW TAP IT ON YOUR PHONE' : 'THE ORDER WAS'}
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            {s.seq.map((v: number, i: number) => (
              <div key={i} className="cond" style={{ width: 116, height: 116, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: hidden ? 54 : 22, background: hidden ? 'rgba(255,255,255,.12)' : WRAP_ITEMS[v].color, border: '2px solid rgba(255,255,255,.5)' }}>
                {hidden ? '?' : WRAP_ITEMS[v].name.toUpperCase()}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', minHeight: 36 }}>
            {s.stage !== 'show' && Object.keys(s.p).map((id) => {
              const p = s.p[id];
              const label = p.ok === true ? 'Got it' : p.ok === false ? 'Missed' : `${p.i}/${s.seq.length}`;
              return (
                <span className="chip" key={id} style={{ background: p.ok === true ? '#1F6E46' : p.ok === false ? '#8E2228' : undefined }}>
                  <span className="dot" style={{ background: players.get(id)?.color }} />{players.get(id)?.name} · {label}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

function CarolTV({ s, players }: Props) {
  const ids = Object.keys(s.p).sort((a, b) => s.p[b].pts - s.p[a].pts).slice(0, 10);
  const top = Math.max(30, ...ids.map((id) => s.p[id].pts));
  return (
    <div className="overlay" style={{ paddingTop: 50 }}>
      <div className="glass panel" style={{ width: 760, alignItems: 'stretch' }}>
        <div className="cond gold" style={{ fontSize: 40, lineHeight: 1, textAlign: 'center' }}>CAROL CLASH</div>
        <div className="muted" style={{ textAlign: 'center' }}>Eyes on your phone. Ring each bell as the note reaches the line.</div>
        {ids.map((id) => (
          <div key={id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 130, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis' }}>{players.get(id)?.name}</div>
            <div style={{ flex: 1, height: 22, borderRadius: 999, background: 'rgba(255,255,255,.12)' }}>
              <div style={{ width: `${(s.p[id].pts / top) * 100}%`, height: 22, borderRadius: 999, background: players.get(id)?.color, transition: 'width .3s' }} />
            </div>
            <div className="cond gold" style={{ width: 50, fontSize: 24, textAlign: 'right' }}>{s.p[id].pts}</div>
            <div className="muted" style={{ width: 86, fontSize: 13 }}>{s.p[id].combo > 2 ? `${s.p[id].combo} in a row` : ''}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BossTV({ s, players, now }: Props) {
  const x = 60 + (1 - s.dist / 100) * 760;
  const shield = now < s.shieldUntil;
  return (
    <>
      <Board scores={s.dmg} players={players} unit=" dmg" />
      <div style={{ position: 'absolute', left: 240, right: 240, top: 150 }}>
        <div className="row cond" style={{ fontSize: 22 }}>
          <span>THE COAL KING</span>
          <span className={shield ? '' : 'gold'}>{shield ? 'SHIELD UP · HOLD YOUR FIRE' : `${Math.ceil(s.hp)} / ${s.maxHp}`}</span>
        </div>
        <div style={{ height: 22, borderRadius: 999, background: 'rgba(6,14,32,.8)', border: '1px solid rgba(255,255,255,.3)', overflow: 'hidden' }}>
          <div style={{ width: `${(s.hp / s.maxHp) * 100}%`, height: '100%', background: 'linear-gradient(90deg,#FF8A1E,#C8323A)', transition: 'width .2s' }} />
        </div>
      </div>
      <div style={{ position: 'absolute', left: 1010, top: 330 }}><Tree /></div>
      <div style={{ position: 'absolute', left: x, top: 372, transform: now - s.lungeAt < 300 ? 'translateX(14px)' : 'none' }}>
        <CoalKing shield={shield} hurt={now - s.hitAt < 120} />
      </div>
    </>
  );
}

export default function TvGame({ id, ...props }: Props & { id: string }) {
  if (!props.s) return null;
  if (id === 'derby') return <DerbyTV {...props} />;
  if (id === 'catch') return <CatchTV {...props} />;
  if (id === 'chimney') return <ChimneyTV {...props} />;
  if (id === 'snowball') return <SnowballTV {...props} />;
  if (id === 'wrap') return <WrapTV {...props} />;
  if (id === 'carol') return <CarolTV {...props} />;
  if (id === 'boss') return <BossTV {...props} />;
  return null;
}
