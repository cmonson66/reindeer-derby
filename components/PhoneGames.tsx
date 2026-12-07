'use client';
import { useEffect, useRef, useState } from 'react';
import { clamp, ordinal, Snapshot } from '@/lib/game';
import { DIGS_NEEDED, FINISH } from '@/lib/games/derby';
import { CATCH_GAIN } from '@/lib/games/catch';
import { TEAM_COLORS, TEAM_NAMES } from '@/lib/games/snowball';
import { WRAP_ITEMS } from '@/lib/games/wrap';
import { CAROL_LEAD_MS, CAROL_NOTES } from '@/lib/games/carol';
import Deer from './Deer';
import { Bell } from './Sprites';

export type Send = (t: string, extra?: { v?: any; n?: number }) => void;
type Me = { id: string; name: string; color: string; deer: string; kid: boolean };
type Props = { me: Me; snap: Snapshot; send: Send };

const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch {} };

function Hoof() {
  return (
    <svg width="96" height="96" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M14 41c-3-8-3-18 2-28 2-4 6-4 7 0v28zM34 41c3-8 3-18-2-28-2-4-6-4-7 0v28z" fill="#fff" />
      <path d="M14 40c-3-8-3-18 2-28 2-4 6-4 7 0v28zM34 40c3-8 3-18-2-28-2-4-6-4-7 0v28z" fill="#7F9BC4" />
    </svg>
  );
}

function Score({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="glass card row">
      <span className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.5 }}>{label}</span>
      <span className="cond gold" style={{ fontSize: 34, lineHeight: 1 }}>{value}</span>
    </div>
  );
}

/* ---------- Reindeer Derby ---------- */
function DerbyPad({ me, snap, send }: Props) {
  type Side = 'L' | 'R';
  const [nextSide, setNextSide] = useState<Side>('L');
  const [msg, setMsg] = useState('');
  const next = useRef<Side>('L');
  const lock = useRef(0);
  const swipeY = useRef(0);
  const pending = useRef({ strides: 0, digs: 0 });
  const sendRef = useRef(send);
  sendRef.current = send;

  useEffect(() => {
    const iv = setInterval(() => {
      const p = pending.current;
      if (!p.strides && !p.digs) return;
      sendRef.current('run', { n: p.strides, v: p.digs });
      pending.current = { strides: 0, digs: 0 };
    }, 250);
    return () => clearInterval(iv);
  }, []);

  const racer = snap.view?.racers?.find((r: any) => r.id === me.id);
  if (!racer) return <div className="glass card">You joined mid-race. You're in for the next challenge.</div>;
  const status: string = racer.status;

  const tap = (side: Side) => {
    if (status !== 'run' && status !== 'ice') return;
    const now = Date.now();
    if (now < lock.current) return;
    if (side === next.current) {
      pending.current.strides++;
      next.current = side === 'L' ? 'R' : 'L';
      setNextSide(next.current);
      if (msg) setMsg('');
    } else {
      lock.current = now + 500;
      setMsg('Stumble! Wrong hoof.');
      buzz(80);
    }
  };

  return (
    <>
      <div className="glass card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="row muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.5 }}>
          <span>{ordinal(racer.place).toUpperCase()} PLACE</span><span style={{ color: '#fff' }}>{snap.timeLeft}s LEFT</span>
        </div>
        <div className="track">
          <div className="end" />
          <div className="me" style={{ left: `${4 + (racer.pos / FINISH) * 66}%` }}>
            <Deer color={me.color} width={82} className={status === 'run' ? 'bob' : status === 'frozen' ? 'frozen' : ''} />
          </div>
        </div>
        <div style={{ fontSize: 15, fontWeight: 600, minHeight: 20 }}>{msg || snap.feed}</div>
      </div>
      {racer.power === 'carrot' && (
        <button className="power carrot" onPointerDown={() => send('use', { v: 'carrot' })}>
          <span><span className="cond" style={{ fontSize: 24, display: 'block', lineHeight: 1 }}>CARROT BOOST</span><span style={{ fontSize: 13 }}>Jump ahead</span></span>
          <span className="chip" style={{ background: '#fff', color: '#17603B' }}>Use</span>
        </button>
      )}
      {racer.power === 'coal' && (
        <button className="power coal" onPointerDown={() => send('use', { v: 'coal' })}>
          <span><span className="cond" style={{ fontSize: 24, display: 'block', lineHeight: 1 }}>LUMP OF COAL</span><span style={{ fontSize: 13 }}>Freeze the leader for 2 seconds</span></span>
          <span className="chip" style={{ background: '#fff', color: '#1B1B22' }}>Throw</span>
        </button>
      )}
      {status === 'drift' && (
        <button className="hazard dig" style={{ border: 0 }}
          onPointerDown={(e) => { swipeY.current = e.clientY; }}
          onPointerUp={(e) => { if (swipeY.current - e.clientY > 30) { pending.current.digs++; buzz(30); } }}>
          <div className="cond" style={{ fontSize: 40, lineHeight: 1 }}>SNOWDRIFT!</div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>Swipe UP to dig out</div>
          <div style={{ fontSize: 16 }}>{Math.min(racer.digs, DIGS_NEEDED)} of {DIGS_NEEDED} scoops</div>
        </button>
      )}
      {status === 'ice' && (
        <button className="hazard icy" style={{ border: 0 }} onPointerDown={() => tap(next.current)}>
          <div className="cond" style={{ fontSize: 44, lineHeight: 1 }}>ICE PATCH!</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>HANDS OFF. Don't tap or you spin.</div>
        </button>
      )}
      {(status === 'spin' || status === 'frozen') && (
        <div className="hazard stun">
          <div className="cond" style={{ fontSize: 44, lineHeight: 1 }}>{status === 'spin' ? 'SPINNING OUT!' : 'FROZEN!'}</div>
          <div style={{ fontSize: 18 }}>{status === 'spin' ? 'You tapped on the ice.' : 'Someone hit you with coal. Hang on.'}</div>
        </div>
      )}
      {status === 'done' && (
        <div className="hazard stun">
          <div className="cond gold" style={{ fontSize: 56, lineHeight: 1 }}>{ordinal(racer.place).toUpperCase()}</div>
          <div style={{ fontSize: 18 }}>You crossed the line.</div>
        </div>
      )}
      {status === 'run' && (
        <>
          <div className="muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.5, textAlign: 'center' }}>ALTERNATE HOOVES TO RUN</div>
          <div className="pads">
            {(['L', 'R'] as Side[]).map((side) => (
              <button key={side} aria-label={side === 'L' ? 'Left hoof' : 'Right hoof'} className={'pad' + (nextSide === side ? ' on' : '')} onPointerDown={() => tap(side)}>
                <Hoof />
                <span className="lbl cond">{side === 'L' ? 'LEFT' : 'RIGHT'}</span>
                <span className="cue">{nextSide === side ? 'Tap now' : 'Wait'}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}

/* ---------- Present Catch ---------- */
function CatchPad({ me, snap, send }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [x, setX] = useState<number | null>(null);
  const drag = useRef<{ startX: number; startAt: number } | null>(null);
  const last = useRef(0);
  const hostX = snap.view?.xs?.[me.id];
  // Until the first slide, the knob sits where the TV has the sack.
  const cur = x ?? (typeof hostX === 'number' ? hostX / 100 : 0.5);

  // The pad works like a trackpad: the sack moves by how far the finger slides, not to where it lands.
  const down = (e: React.PointerEvent) => { drag.current = { startX: e.clientX, startAt: cur }; };
  const move = (e: React.PointerEvent, force = false) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || !drag.current) return;
    const v = clamp(drag.current.startAt + ((e.clientX - drag.current.startX) / r.width) * CATCH_GAIN, 0.03, 0.97);
    setX(v);
    const now = Date.now();
    if (force || now - last.current > 90) {
      last.current = now;
      send('x', { v: Math.round(v * 1000) / 1000 });
    }
  };
  const up = (e: React.PointerEvent) => { move(e, true); drag.current = null; };

  return (
    <>
      <Score label={`PRESENTS · ${snap.timeLeft}s LEFT`} value={snap.view?.scores?.[me.id] ?? 0} />
      <div ref={ref} className="hazard dig slide" onPointerDown={down} onPointerMove={(e) => move(e)} onPointerUp={up} onPointerCancel={() => { drag.current = null; }}>
        <div className="cond" style={{ fontSize: 30, lineHeight: 1 }}>SLIDE LEFT AND RIGHT</div>
        <div style={{ fontSize: 15 }}>Slide anywhere, like a trackpad. Lift and slide again to go farther.</div>
        <div className="rail"><div className="knob" style={{ left: `${cur * 100}%`, background: me.color }} /></div>
        <div style={{ fontSize: 13 }}>The dot shows where your sack is across the TV.</div>
      </div>
    </>
  );
}

/* ---------- Chimney Drop ---------- */
function ChimneyPad({ me, snap, send }: Props) {
  const last = snap.view?.last?.[me.id];
  const [cool, setCool] = useState(false);
  const drop = () => {
    if (cool) return;
    send('drop');
    buzz(20);
    setCool(true);
    setTimeout(() => setCool(false), 1000);
  };
  return (
    <>
      <Score label={`DELIVERED · ${snap.timeLeft}s LEFT`} value={snap.view?.scores?.[me.id] ?? 0} />
      <div className="glass card" style={{ fontWeight: 600, minHeight: 46 }}>
        {last && last.at ? (last.pts > 0 ? `Down the chimney! +${last.pts}` : 'Missed the chimney.') : 'Presents drift forward as they fall, so drop a little early.'}
      </div>
      <button className={'pad' + (cool ? '' : ' on')} style={{ flex: 1, minHeight: 260 }} onPointerDown={drop}>
        <span className="lbl cond" style={{ fontSize: 64 }}>DROP</span>
        <span className="cue">{cool ? 'Reloading' : 'Tap to drop'}</span>
      </button>
    </>
  );
}

/* ---------- Snowball Fight ---------- */
function SnowballPad({ me, snap, send }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [y, setY] = useState(0.5);
  const last = useRef(0);
  const f = snap.view?.f?.[me.id];
  if (!f) return <div className="glass card">You joined mid-fight. You're in for the next challenge.</div>;
  const move = (e: React.PointerEvent, force = false) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const v = clamp((e.clientY - r.top) / r.height, 0, 1);
    setY(v);
    const now = Date.now();
    if (force || now - last.current > 90) {
      last.current = now;
      send('y', { v: Math.round(v * 1000) / 1000 });
    }
  };
  if (f.hp <= 0) {
    return (
      <div className="hazard stun">
        <div className="cond" style={{ fontSize: 44, lineHeight: 1 }}>YOU'RE A SNOWMAN</div>
        <div style={{ fontSize: 18 }}>Cheer for the {TEAM_NAMES[f.team].toLowerCase()}!</div>
      </div>
    );
  }
  return (
    <>
      <div className="glass card row" style={{ borderLeft: `8px solid ${TEAM_COLORS[f.team]}` }}>
        <span className="cond" style={{ fontSize: 24 }}>{TEAM_NAMES[f.team].toUpperCase()}</span>
        <span style={{ fontWeight: 700 }}>Lives: {'●'.repeat(f.hp)}{'○'.repeat(3 - f.hp)}</span>
      </div>
      <div style={{ flex: 1, minHeight: 300, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <div ref={ref} className="hazard dig slide" style={{ minHeight: 0, position: 'relative' }}
          onPointerDown={(e) => move(e, true)} onPointerMove={(e) => move(e)} onPointerUp={(e) => move(e, true)}>
          <div className="cond" style={{ position: 'absolute', left: 0, right: 0, top: 14, fontSize: 18, lineHeight: 1 }}>DRAG UP / DOWN</div>
          <div className="knob" style={{ position: 'absolute', left: '50%', top: `${16 + y * 74}%`, background: TEAM_COLORS[f.team] }} />
        </div>
        <button className="pad on" onPointerDown={() => { send('throw'); buzz(20); }}>
          <span className="lbl cond">THROW</span>
          <span className="cue">Fires straight across</span>
        </button>
      </div>
    </>
  );
}

/* ---------- Wrap Race ---------- */
function WrapPad({ me, snap, send }: Props) {
  const v = snap.view || {};
  const mine = v.p?.[me.id];
  if (!mine) return <div className="glass card">You joined mid-game. You're in for the next challenge.</div>;
  const canTap = v.stage === 'enter' && mine.ok === null;
  const status =
    v.stage === 'show' ? 'Watch the TV and memorize the order.'
      : mine.ok === true ? 'Wrapped! Nice memory.'
        : mine.ok === false ? 'Wrong order. Wait for the next round.'
          : `Tap the order: ${mine.i} of ${v.len}`;
  return (
    <>
      <Score label={`ROUND ${v.round} OF ${v.rounds}`} value={v.scores?.[me.id] ?? 0} />
      <div className="glass card" style={{ fontWeight: 600, fontSize: 17 }}>{status}</div>
      <div style={{ flex: 1, minHeight: 300, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, opacity: canTap ? 1 : 0.4 }}>
        {WRAP_ITEMS.map((it, i) => (
          <button key={it.name} className="wrapbtn cond" style={{ background: it.color }} disabled={!canTap}
            onPointerDown={() => { if (canTap) { send('seq', { v: i }); buzz(15); } }}>
            {it.name.toUpperCase()}
          </button>
        ))}
      </div>
    </>
  );
}

/* ---------- Carol Clash ---------- */
const HIGHWAY = 330;
const HIT_Y = 280;
const SPEED = 0.26; // pixels per millisecond

function CarolPad({ send }: Props) {
  const start = useRef(0);
  const hit = useRef<boolean[]>(CAROL_NOTES.map(() => false));
  const miss = useRef<boolean[]>(CAROL_NOTES.map(() => false));
  const score = useRef({ pts: 0, combo: 0 });
  const sent = useRef(-1);
  const audio = useRef<AudioContext | null>(null);
  const sendRef = useRef(send);
  sendRef.current = send;
  const [, setTick] = useState(0);
  const [label, setLabel] = useState('Ring each bell on the gold line');

  useEffect(() => {
    start.current = performance.now() + CAROL_LEAD_MS;
    let raf = 0;
    const loop = () => {
      const t = performance.now() - start.current;
      CAROL_NOTES.forEach((n, i) => {
        if (!hit.current[i] && !miss.current[i] && t - n.t > 180) {
          miss.current[i] = true;
          score.current.combo = 0;
        }
      });
      setTick((x) => (x + 1) % 1000000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const iv = setInterval(() => {
      if (score.current.pts !== sent.current) {
        sent.current = score.current.pts;
        sendRef.current('score', { v: { ...score.current } });
      }
    }, 400);
    return () => { cancelAnimationFrame(raf); clearInterval(iv); };
  }, []);

  const ring = (freq: number, good: boolean) => {
    try {
      if (!audio.current) audio.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      const ctx = audio.current;
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      [1, 2].forEach((mult) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = good ? 'triangle' : 'sawtooth';
        osc.frequency.value = (good ? freq : 110) * mult;
        gain.gain.setValueAtTime(good ? 0.25 / mult : 0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + (good ? 0.45 : 0.12));
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.5);
      });
    } catch {}
  };

  const tap = (lane: 0 | 1) => {
    const t = performance.now() - start.current;
    let best = -1;
    let bestD = 181;
    CAROL_NOTES.forEach((n, i) => {
      const d = Math.abs(n.t - t);
      if (n.lane === lane && !hit.current[i] && !miss.current[i] && d < bestD) { best = i; bestD = d; }
    });
    if (best >= 0) {
      hit.current[best] = true;
      score.current.pts += bestD < 80 ? 3 : 1;
      score.current.combo++;
      setLabel(bestD < 80 ? 'Perfect!' : 'Good');
      ring(CAROL_NOTES[best].f, true);
    } else {
      score.current.combo = 0;
      setLabel('Miss');
      ring(0, false);
    }
  };

  const t = performance.now() - start.current;
  return (
    <>
      <Score label={score.current.combo > 2 ? `${score.current.combo} IN A ROW` : 'JINGLE BELLS'} value={score.current.pts} />
      <div className="highway" style={{ height: HIGHWAY }}>
        <div className="hitline" style={{ top: HIT_Y }} />
        <div className="cond" style={{ position: 'absolute', left: 0, right: 0, top: 8, textAlign: 'center', fontSize: 22 }}>
          {t < 0 ? `Starts in ${Math.ceil(-t / 1000)}` : label}
        </div>
        {CAROL_NOTES.map((n, i) => {
          if (hit.current[i]) return null;
          const y = HIT_Y - (n.t - t) * SPEED;
          if (y < -30 || y > HIGHWAY + 10) return null;
          return <div key={i} className="note" style={{ top: y - 16, left: n.lane === 0 ? '25%' : '75%', opacity: miss.current[i] ? 0.3 : 1 }} />;
        })}
      </div>
      <div className="pads" style={{ minHeight: 190 }}>
        {([0, 1] as const).map((lane) => (
          <button key={lane} className="pad" aria-label={lane === 0 ? 'Left bell' : 'Right bell'} onPointerDown={() => tap(lane)}>
            <Bell />
            <span className="lbl cond" style={{ fontSize: 26 }}>{lane === 0 ? 'LEFT' : 'RIGHT'}</span>
          </button>
        ))}
      </div>
    </>
  );
}

/* ---------- Coal King Showdown ---------- */
function BossPad({ me, snap, send }: Props) {
  const [, setTick] = useState(0);
  const [msg, setMsg] = useState('Tap THROW when the marker is in the green.');
  const lock = useRef(0);
  const v = snap.view || {};
  useEffect(() => {
    let raf = 0;
    const loop = () => { setTick((x) => (x + 1) % 1000000); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  const pos = Math.abs(((performance.now() / 850) % 2) - 1); // sweeps 0..1..0
  const fire = () => {
    const now = Date.now();
    if (now < lock.current) return;
    if (v.shield) {
      lock.current = now + 500;
      setMsg('His shield is up! That made him lunge.');
      send('hit', { v: 2 });
      buzz(120);
      return;
    }
    const off = Math.abs(pos - 0.5);
    if (off < 0.07) { send('hit', { v: 4 }); setMsg('Bullseye! Double damage.'); lock.current = now + 400; buzz(30); }
    else if (off < 0.2) { send('hit', { v: 2 }); setMsg('Hit!'); lock.current = now + 400; buzz(15); }
    else { setMsg('Missed. Wait for the green.'); lock.current = now + 700; }
  };
  return (
    <>
      <Score label="YOUR DAMAGE" value={v.scores?.[me.id] ?? 0} />
      <div className="glass card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="row" style={{ fontWeight: 700 }}>
          <span>Coal King</span><span>{Math.ceil(v.hp ?? 0)} / {v.maxHp ?? 0}</span>
        </div>
        <div style={{ height: 14, borderRadius: 999, background: 'rgba(255,255,255,.15)', overflow: 'hidden' }}>
          <div style={{ width: `${((v.hp ?? 0) / (v.maxHp || 1)) * 100}%`, height: '100%', background: 'linear-gradient(90deg,#FF8A1E,#C8323A)' }} />
        </div>
        <div className="muted" style={{ fontSize: 14 }}>He is {v.dist ?? 100} steps from the tree.</div>
      </div>
      <div className="glass card" style={{ fontWeight: 600, minHeight: 46 }}>{v.shield ? 'SHIELD UP. HOLD YOUR FIRE!' : msg}</div>
      <div className="meter">
        <div className="zone good" /><div className="zone crit" />
        <div className="marker" style={{ left: `${pos * 100}%` }} />
      </div>
      <button className={'pad' + (v.shield ? '' : ' on')} style={{ flex: 1, minHeight: 220 }} onPointerDown={fire}>
        <span className="lbl cond" style={{ fontSize: 56 }}>THROW</span>
        <span className="cue">{v.shield ? 'Wait…' : 'Hit the green'}</span>
      </button>
    </>
  );
}

export default function PhoneGame(props: Props & { id: string }) {
  const { id, ...rest } = props;
  if (id === 'derby') return <DerbyPad {...rest} />;
  if (id === 'catch') return <CatchPad {...rest} />;
  if (id === 'chimney') return <ChimneyPad {...rest} />;
  if (id === 'snowball') return <SnowballPad {...rest} />;
  if (id === 'wrap') return <WrapPad {...rest} />;
  if (id === 'carol') return <CarolPad {...rest} />;
  if (id === 'boss') return <BossPad {...rest} />;
  return null;
}
