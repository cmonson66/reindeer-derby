'use client';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { COLORS, DEER, ordinal, Player, randomId, Snapshot } from '@/lib/game';
import Deer from '@/components/Deer';
import PhoneGame, { Send } from '@/components/PhoneGames';

type Me = Omit<Player, 'online'>;

export default function Play() {
  const params = useParams<{ code: string }>();
  const code = String(params.code || '').toUpperCase();
  const [me, setMe] = useState<Me | null>(null);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [form, setForm] = useState({ name: '', kid: false, color: COLORS[0], deer: DEER[0] });
  const chan = useRef<any>(null);
  const ready = useRef(false);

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
    return () => {
      ready.current = false;
      client.removeChannel(ch);
    };
  }, [me, code]);

  const send: Send = (t, extra) => {
    if (me && ready.current) chan.current?.send({ type: 'broadcast', event: 'input', payload: { id: me.id, t, ...extra } });
  };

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
            <h1 className="cond" style={{ fontSize: 36, margin: 0, lineHeight: 1 }}>SAVE CHRISTMAS</h1>
            <span className="chip gold">Room {code}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Deer color={form.color} width={170} className="bob" />
          </div>
          <div className="glass card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label htmlFor="name" style={{ fontWeight: 700 }}>Your name</label>
            <input id="name" className="field" value={form.name} maxLength={14} placeholder="Name"
              onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <div style={{ fontWeight: 700 }}>Your color</div>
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
              Kid player (derby speed bonus)
            </label>
            <button className="btn" disabled={!form.name.trim()} onClick={join}>Join the adventure</button>
          </div>
        </div>
      </main>
    );
  }

  const nameOf = (id: string) => snap?.players.find((p) => p.id === id);
  const phase = snap?.phase;

  const header = (
    <div className="glass card row">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 14, height: 36, borderRadius: 4, background: me.color, border: '1px solid rgba(255,255,255,.7)' }} />
        <div>
          <div className="cond" style={{ fontSize: 28, lineHeight: 1, textTransform: 'uppercase' }}>{me.name}</div>
          <div className="muted" style={{ fontSize: 13, fontWeight: 500 }}>
            {snap && phase !== 'lobby' ? `Stop ${snap.stop + 1} of ${snap.stops} · ${snap.title}` : 'Room ' + code}
          </div>
        </div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div className="muted" style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5 }}>CANDY CANES</div>
        <div className="cond gold" style={{ fontSize: 34, lineHeight: 1 }}>{snap?.totals[me.id] || 0}</div>
      </div>
    </div>
  );

  let body: React.ReactNode;
  if (!snap) {
    body = <div className="glass card">Connecting to the TV… Make sure the host screen is open on room {code}.</div>;
  } else if (phase === 'lobby') {
    body = <div className="glass card" style={{ fontSize: 18, fontWeight: 600 }}>You're in. Watch the TV, the adventure starts soon.</div>;
  } else if (phase === 'map') {
    body = (
      <div className="glass card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div className="muted" style={{ fontWeight: 700, letterSpacing: 1.5, fontSize: 12 }}>NEXT STOP · {snap.place.toUpperCase()}</div>
        <div className="cond gold" style={{ fontSize: 36, lineHeight: 1 }}>{snap.title.toUpperCase()}</div>
        <div>Watch the TV. The host starts the challenge.</div>
      </div>
    );
  } else if (phase === 'intro') {
    body = (
      <div className="glass card" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="cond gold" style={{ fontSize: 36, lineHeight: 1 }}>{snap.title.toUpperCase()}</div>
        <div style={{ fontSize: 17 }}>{snap.how}</div>
        <div className="cond" style={{ fontSize: 96, lineHeight: 1 }}>{snap.timeLeft}</div>
      </div>
    );
  } else if (phase === 'play') {
    body = <PhoneGame key={snap.stop + '-' + snap.gameId} id={snap.gameId} me={me} snap={snap} send={send} />;
  } else if (phase === 'results') {
    const place = snap.order.indexOf(me.id) + 1;
    body = (
      <div className="glass card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="cond gold" style={{ fontSize: 30, lineHeight: 1.05 }}>{snap.note.toUpperCase()}</div>
        {place > 0 && (
          <div style={{ fontSize: 18, fontWeight: 700 }}>
            You finished {ordinal(place)} and earned +{snap.points[me.id] || 0} candy canes.
          </div>
        )}
        {snap.order.slice(0, 6).map((id, i) => (
          <div className="row" key={id} style={{ fontWeight: 600 }}>
            <span className="chip"><span className="dot" style={{ background: nameOf(id)?.color }} />{ordinal(i + 1)} · {nameOf(id)?.name}</span>
            <span className="gold">+{snap.points[id] || 0}</span>
          </div>
        ))}
        <div className="muted">Watch the TV for the next stop.</div>
      </div>
    );
  } else {
    const totals = Object.entries(snap.totals).sort((a, b) => b[1] - a[1]);
    body = (
      <div className="glass card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="muted" style={{ fontWeight: 700, letterSpacing: 1.5, fontSize: 12 }}>
          {snap.won ? 'CHRISTMAS IS SAVED' : 'THE COAL KING GOT AWAY WITH IT'}
        </div>
        <div className="cond gold" style={{ fontSize: 32, lineHeight: 1.05 }}>
          {(nameOf(snap.champion)?.name || '').toUpperCase()} IS THE CANDY CANE CHAMPION
        </div>
        {totals.map(([id, n], i) => (
          <div className="row" key={id} style={{ fontWeight: 600 }}>
            <span className="chip"><span className="dot" style={{ background: nameOf(id)?.color }} />{ordinal(i + 1)} · {nameOf(id)?.name}</span>
            <span className="gold">{n}{id === me.id ? ' · You' : ''}</span>
          </div>
        ))}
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
