'use client';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { COLORS, DEER, DIGS_NEEDED, FINISH, Input, ordinal, Player, randomId, Snapshot } from '@/lib/game';
import Deer from '@/components/Deer';

type Me = Omit<Player, 'online'>;
type Side = 'L' | 'R';

function Hoof() {
  return (
    <svg width="96" height="96" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M14 41c-3-8-3-18 2-28 2-4 6-4 7 0v28zM34 41c3-8 3-18-2-28-2-4-6-4-7 0v28z" fill="#fff" />
      <path d="M14 40c-3-8-3-18 2-28 2-4 6-4 7 0v28zM34 40c3-8 3-18-2-28-2-4-6-4-7 0v28z" fill="#7F9BC4" />
    </svg>
  );
}

export default function Play() {
  const params = useParams<{ code: string }>();
  const code = String(params.code || '').toUpperCase();
  const [me, setMe] = useState<Me | null>(null);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [form, setForm] = useState({ name: '', kid: false, color: COLORS[0], deer: DEER[0] });
  const [nextSide, setNextSide] = useState<Side>('L');
  const [msg, setMsg] = useState('');
  const [myBet, setMyBet] = useState('');
  const chan = useRef<any>(null);
  const ready = useRef(false);
  const pending = useRef({ strides: 0, digs: 0 });
  const next = useRef<Side>('L');
  const lock = useRef(0);
  const swipeY = useRef(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('derby-me');
      if (raw) {
        const m = JSON.parse(raw);
        setForm({ name: m.name || '', kid: !!m.kid, color: m.color || COLORS[0], deer: m.deer || DEER[0] });
      }
    } catch {}
  }, []);

  const join = () => {
    const name = form.name.trim().slice(0, 14);
    if (!name) return;
    let id = '';
    try { id = localStorage.getItem('derby-id') || ''; } catch {}
    if (!id) id = randomId();
    const m: Me = { id, name, kid: form.kid, color: form.color, deer: form.deer };
    try {
      localStorage.setItem('derby-id', id);
      localStorage.setItem('derby-me', JSON.stringify(m));
    } catch {}
    setMe(m);
  };

  useEffect(() => {
    if (!me || !supabase) return;
    const client = supabase;
    const ch = client.channel('derby-' + code, { config: { broadcast: { self: false }, presence: { key: me.id } } });
    ch.on('broadcast', { event: 'state' }, ({ payload }) => setSnap(payload as Snapshot));
    ch.subscribe((status) => {
      ready.current = status === 'SUBSCRIBED';
      if (ready.current) ch.track(me);
    });
    chan.current = ch;
    const flush = setInterval(() => {
      const p = pending.current;
      if (!ready.current || (!p.strides && !p.digs)) return;
      const payload: Input = { id: me.id, strides: p.strides, digs: p.digs };
      pending.current = { strides: 0, digs: 0 };
      ch.send({ type: 'broadcast', event: 'input', payload });
    }, 250);
    return () => {
      clearInterval(flush);
      ready.current = false;
      client.removeChannel(ch);
    };
  }, [me, code]);

  const phase = snap?.phase;
  const label = snap?.label;
  useEffect(() => {
    if (phase === 'countdown') {
      setMyBet('');
      setMsg('');
      next.current = 'L';
      setNextSide('L');
      pending.current = { strides: 0, digs: 0 };
    }
  }, [phase, label]);

  const send = (extra: Partial<Input>) => {
    if (me && ready.current) chan.current?.send({ type: 'broadcast', event: 'input', payload: { id: me.id, ...extra } });
  };

  const racer = me ? snap?.racers.find((r) => r.id === me.id) : undefined;
  const status = racer?.status || 'run';

  const tap = (side: Side) => {
    if (phase !== 'race' || !racer) return;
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
      try { navigator.vibrate?.(80); } catch {}
    }
  };

  const dig = () => {
    pending.current.digs++;
    try { navigator.vibrate?.(30); } catch {}
  };

  const nameOf = (id: string) => snap?.players.find((p) => p.id === id);

  if (!supabase) {
    return (
      <main className="phone"><div className="col" style={{ justifyContent: 'center' }}>
        <div className="glass card">Supabase keys are missing. Add them and redeploy.</div>
      </div></main>
    );
  }

  if (!me) {
    return (
      <main className="phone">
        <div className="stars" />
        <div className="snow" />
        <div className="col">
          <div className="row">
            <h1 className="cond" style={{ fontSize: 36, margin: 0, lineHeight: 1 }}>REINDEER DERBY</h1>
            <span className="chip gold">Room {code}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Deer color={form.color} width={170} className="bob" />
          </div>
          <div className="glass card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label htmlFor="name" style={{ fontWeight: 700 }}>Your name</label>
            <input id="name" className="field" value={form.name} maxLength={14} placeholder="Name"
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <div style={{ fontWeight: 700 }}>Harness color</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {COLORS.map((c) => (
                <button key={c} aria-label={'Color ' + c} className={'swatch' + (form.color === c ? ' on' : '')}
                  style={{ background: c }} onClick={() => setForm({ ...form, color: c })} />
              ))}
            </div>
            <div style={{ fontWeight: 700 }}>Your reindeer</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {DEER.map((d) => (
                <button key={d} className={'pick' + (form.deer === d ? ' on' : '')} onClick={() => setForm({ ...form, deer: d })}>{d}</button>
              ))}
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, fontWeight: 600 }}>
              <input type="checkbox" checked={form.kid} style={{ width: 22, height: 22 }}
                onChange={(e) => setForm({ ...form, kid: e.target.checked })} />
              Kid racer (speed bonus)
            </label>
            <button className="btn" disabled={!form.name.trim()} onClick={join}>Join the race</button>
          </div>
        </div>
      </main>
    );
  }

  const header = (
    <div className="glass card row">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 14, height: 36, borderRadius: 4, background: me.color, border: '1px solid rgba(255,255,255,.7)' }} />
        <div>
          <div className="cond" style={{ fontSize: 28, lineHeight: 1, textTransform: 'uppercase' }}>{me.name}</div>
          <div className="muted" style={{ fontSize: 13, fontWeight: 500 }}>Riding {me.deer} · {snap?.label || 'Room ' + code}</div>
        </div>
      </div>
      <div style={{ textAlign: 'right' }}>
        {racer && phase !== 'countdown' ? (
          <>
            <div className="muted" style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5 }}>PLACE</div>
            <div className="cond gold" style={{ fontSize: 34, lineHeight: 1 }}>{ordinal(racer.place).toUpperCase()}</div>
          </>
        ) : (
          <>
            <div className="muted" style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5 }}>CANDY CANES</div>
            <div className="cond gold" style={{ fontSize: 34, lineHeight: 1 }}>{snap?.canes[me.id] || 0}</div>
          </>
        )}
      </div>
    </div>
  );

  const standings = snap && (
    <div className="glass card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {[...snap.racers].sort((a, b) => a.place - b.place).map((r) => (
        <div className="row" key={r.id} style={{ fontWeight: 600 }}>
          <span className="chip"><span className="dot" style={{ background: nameOf(r.id)?.color }} />{ordinal(r.place)} · {nameOf(r.id)?.name}</span>
          <span className="muted">{Math.round(r.pos)}%</span>
        </div>
      ))}
    </div>
  );

  let body: React.ReactNode;
  if (!snap) {
    body = <div className="glass card">Connecting to the TV… Make sure the host screen is open on room {code}.</div>;
  } else if (phase === 'lobby') {
    body = <div className="glass card" style={{ fontSize: 18, fontWeight: 600 }}>You're in. Watch the TV, the derby starts soon.</div>;
  } else if (phase === 'countdown' && racer) {
    body = (
      <div className="glass card" style={{ textAlign: 'center' }}>
        <div className="muted" style={{ fontWeight: 700, letterSpacing: 1.5 }}>YOU'RE RACING · GET READY</div>
        <div className="cond gold" style={{ fontSize: 96, lineHeight: 1 }}>{snap.timeLeft}</div>
        <div>Alternate LEFT and RIGHT hooves as fast as you can.</div>
      </div>
    );
  } else if (phase === 'countdown') {
    body = (
      <div className="glass card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontWeight: 700 }}>Pick the winner ({snap.timeLeft}s) for 3 candy canes</div>
        {snap.racers.map((r) => (
          <button key={r.id} className={'pick' + (myBet === r.id ? ' on' : '')} style={{ minHeight: 52, fontSize: 17 }}
            onClick={() => { setMyBet(r.id); send({ bet: r.id }); }}>
            {nameOf(r.id)?.name} on {nameOf(r.id)?.deer}
          </button>
        ))}
      </div>
    );
  } else if (phase === 'race' && racer) {
    body = (
      <>
        <div className="glass card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="row muted" style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.5 }}>
            <span>TO THE FINISH</span><span style={{ color: '#fff' }}>{snap.timeLeft}s LEFT</span>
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
          <button className="power carrot" onPointerDown={() => send({ use: 'carrot' })}>
            <span><span className="cond" style={{ fontSize: 24, display: 'block', lineHeight: 1 }}>CARROT BOOST</span>
              <span style={{ fontSize: 13 }}>Jump ahead</span></span>
            <span className="chip" style={{ background: '#fff', color: '#17603B' }}>Use</span>
          </button>
        )}
        {racer.power === 'grinch' && (
          <button className="power grinch" onPointerDown={() => send({ use: 'grinch' })}>
            <span><span className="cond" style={{ fontSize: 24, display: 'block', lineHeight: 1 }}>GRINCH CARD</span>
              <span style={{ fontSize: 13 }}>Freeze the leader for 2 seconds</span></span>
            <span className="chip" style={{ background: '#fff', color: '#3F5A0C' }}>Use</span>
          </button>
        )}

        {status === 'drift' && (
          <button className="hazard dig" style={{ border: 0 }}
            onPointerDown={(e) => { swipeY.current = e.clientY; }}
            onPointerUp={(e) => { if (swipeY.current - e.clientY > 30) dig(); }}>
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
            <div style={{ fontSize: 18 }}>{status === 'spin' ? 'You tapped on the ice.' : 'The Grinch got you. Hang on.'}</div>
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
                <button key={side} aria-label={side === 'L' ? 'Left hoof' : 'Right hoof'}
                  className={'pad' + (nextSide === side ? ' on' : '')} onPointerDown={() => tap(side)}>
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
  } else if (phase === 'race') {
    body = (
      <>
        <div className="glass card" style={{ fontWeight: 600 }}>
          {myBet ? `Your pick: ${nameOf(myBet)?.name}` : 'You are watching this heat.'} · {snap.timeLeft}s left
        </div>
        {standings}
      </>
    );
  } else {
    const order = snap.order;
    body = (
      <div className="glass card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="cond gold" style={{ fontSize: 32, lineHeight: 1 }}>
          {phase === 'champion' ? `${nameOf(snap.champion)?.name || ''} WINS THE DERBY` : 'HEAT RESULTS'}
        </div>
        {order.map((id, i) => (
          <div className="row" key={id} style={{ fontWeight: 600 }}>
            <span className="chip"><span className="dot" style={{ background: nameOf(id)?.color }} />{ordinal(i + 1)} · {nameOf(id)?.name}</span>
            {id === me.id && <span className="gold">You</span>}
          </div>
        ))}
        {myBet && <div className="muted">{myBet === order[0] ? 'Your pick won. +3 candy canes.' : 'Your pick lost this time.'}</div>}
        <div className="muted">Watch the TV for the next race.</div>
      </div>
    );
  }

  return (
    <main className="phone">
      <div className="stars" />
      <div className="snow" />
      <div className="col">
        {header}
        {body}
      </div>
    </main>
  );
}
