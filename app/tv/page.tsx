'use client';
import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '@/lib/supabase';
import { FINISH, Input, ordinal, roomCode } from '@/lib/game';
import { backToLobby, heatLabel, isFinal, newSim, nextHeat, onInput, Sim, SimRacer, snapshot, startTournament, step } from '@/lib/host';
import Deer from '@/components/Deer';
import Scene from '@/components/Scene';

const TRACK = 880;

function badgeFor(r: SimRacer, now: number): string {
  if (r.status === 'frozen') return 'Frozen';
  if (r.status === 'drift') return 'Digging out';
  if (r.status === 'spin') return 'Spinning';
  if (r.status === 'ice') return 'On ice';
  if (r.status === 'done') return 'Finished';
  if (now < r.badgeUntil) return r.badge;
  if (r.power === 'carrot') return 'Has a carrot';
  if (r.power === 'grinch') return 'Has the Grinch card';
  return '';
}

export default function TV() {
  const [code, setCode] = useState('');
  const [origin, setOrigin] = useState('');
  const [scale, setScale] = useState(1);
  const [, setTick] = useState(0);
  const g = useRef<Sim>(newSim());

  useEffect(() => {
    setCode(roomCode());
    setOrigin(window.location.origin);
    const fit = () => setScale(Math.min(window.innerWidth / 1280, window.innerHeight / 720));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  useEffect(() => {
    if (!code || !supabase) return;
    const client = supabase;
    const s = g.current;
    let ready = false;
    const ch = client.channel('derby-' + code, { config: { broadcast: { self: false } } });
    ch.on('presence', { event: 'sync' }, () => {
      const state = ch.presenceState() as Record<string, any[]>;
      const seen = new Set<string>();
      Object.values(state).forEach((list) =>
        list.forEach((p) => {
          if (!p.id || !p.name) return;
          seen.add(p.id);
          s.players.set(p.id, { id: p.id, name: String(p.name).slice(0, 14), color: p.color, deer: p.deer, kid: !!p.kid, online: true });
        })
      );
      s.players.forEach((p) => { if (!seen.has(p.id)) p.online = false; });
    });
    ch.on('broadcast', { event: 'input' }, ({ payload }) => onInput(s, payload as Input, Date.now()));
    ch.subscribe((status) => { ready = status === 'SUBSCRIBED'; });

    let raf = 0;
    let last = Date.now();
    let lastSend = 0;
    const loop = () => {
      const now = Date.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      step(s, now, dt);
      const every = s.phase === 'race' ? 200 : s.phase === 'countdown' ? 500 : 1000;
      if (ready && now - lastSend >= every) {
        lastSend = now;
        ch.send({ type: 'broadcast', event: 'state', payload: snapshot(s, now) });
      }
      setTick((t) => (t + 1) % 1000000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      client.removeChannel(ch);
    };
  }, [code]);

  const s = g.current;
  const now = Date.now();
  const snap = snapshot(s, now);
  const joinUrl = origin && code ? `${origin}/play/${code}` : '';
  const online = snap.players.filter((p) => p.online);
  const player = (id: string) => s.players.get(id);
  const showTrack = s.phase !== 'lobby';
  const caneBoard = Object.entries(s.canes).sort((a, b) => b[1] - a[1]).slice(0, 3);

  if (!supabase) {
    return (
      <main className="tv-wrap">
        <div className="glass panel" style={{ maxWidth: 560 }}>
          <h1 className="cond" style={{ margin: 0 }}>Supabase keys are missing</h1>
          <p className="muted" style={{ margin: 0, textAlign: 'center' }}>
            Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then restart.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="tv-wrap">
      <div className="stage" style={{ transform: `scale(${scale})` }}>
        <Scene />

        {showTrack && (
          <div className="lanes">
            {s.racers.map((r) => {
              const p = player(r.id);
              const view = snap.racers.find((v) => v.id === r.id);
              const badge = badgeFor(r, now);
              const cls = r.status === 'run' ? 'bob' : r.status === 'spin' ? 'spin' : r.status === 'frozen' ? 'frozen' : '';
              return (
                <div className="lane" key={r.id}>
                  {!r.driftDone && <div className="drift" style={{ left: 300 + (r.drift / FINISH) * TRACK }} />}
                  <div className="ice" style={{ left: 200 + (r.ice / FINISH) * TRACK }} />
                  <div className="plate">
                    <div className="num cond" style={{ background: p?.color }}>{view?.place}</div>
                    <div>
                      <div className="cond" style={{ fontSize: 21, lineHeight: 1, textTransform: 'uppercase' }}>{p?.name}</div>
                      <div className="muted" style={{ fontSize: 12, fontWeight: 500 }}>
                        {p?.deer}{snap.bets[r.id] ? ` · ${snap.bets[r.id]} bet${snap.bets[r.id] > 1 ? 's' : ''}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="runner" style={{ left: 180 + (r.pos / FINISH) * TRACK }}>
                    {badge && <div className="badge">{badge}</div>}
                    <Deer color={p?.color || '#C8323A'} className={cls} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="snow" />
        <div className="vignette" />

        <div className="hud">
          <div className="glass" style={{ padding: '10px 18px', display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ background: '#C8323A', borderRadius: 6, padding: '4px 10px', fontSize: 13, fontWeight: 700, letterSpacing: 1.5 }}>LIVE</div>
            <div>
              <div className="cond" style={{ fontSize: 34, lineHeight: 1, letterSpacing: 1 }}>REINDEER DERBY</div>
              <div className="muted" style={{ fontSize: 14, fontWeight: 500 }}>
                {heatLabel(s)}{showTrack && !isFinal(s) ? ' · Top 2 advance' : ''}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            {s.phase === 'race' && (
              <div className="glass" style={{ padding: '8px 18px', textAlign: 'center' }}>
                <div className="muted" style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5 }}>TIME LEFT</div>
                <div className="cond gold" style={{ fontSize: 40, lineHeight: 1 }}>0:{String(snap.timeLeft).padStart(2, '0')}</div>
              </div>
            )}
            {s.phase !== 'lobby' && joinUrl && (
              <div className="glass" style={{ padding: '8px 14px 8px 8px', display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ background: '#fff', padding: 4, borderRadius: 6, lineHeight: 0 }}>
                  <QRCodeSVG value={joinUrl} size={48} />
                </div>
                <div>
                  <div className="muted" style={{ fontSize: 12, fontWeight: 600 }}>Scan to join</div>
                  <div className="gold" style={{ fontSize: 15, fontWeight: 700 }}>Room {code}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {s.phase === 'lobby' && (
          <div className="overlay">
            <div className="glass panel" style={{ flexDirection: 'row', gap: 36, alignItems: 'center' }}>
              <div style={{ background: '#fff', padding: 12, borderRadius: 12, lineHeight: 0 }}>
                {joinUrl && <QRCodeSVG value={joinUrl} size={230} />}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: 460 }}>
                <div className="cond" style={{ fontSize: 44, lineHeight: 1 }}>SCAN TO JOIN THE RACE</div>
                <div className="muted" style={{ fontSize: 17 }}>
                  Or open <b style={{ color: '#fff' }}>{origin.replace(/^https?:\/\//, '')}</b> and enter room <b className="gold">{code}</b>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, minHeight: 40 }}>
                  {online.length === 0 && <span className="muted">Waiting for racers…</span>}
                  {online.map((p) => (
                    <span className="chip" key={p.id}><span className="dot" style={{ background: p.color }} />{p.name}</span>
                  ))}
                </div>
                <button className="btn" disabled={online.length === 0} onClick={() => startTournament(s, Date.now())}>
                  Start the derby ({online.length} {online.length === 1 ? 'racer' : 'racers'})
                </button>
              </div>
            </div>
          </div>
        )}

        {s.phase === 'countdown' && (
          <div className="overlay" style={{ alignItems: 'flex-start', paddingTop: 120 }}>
            <div className="glass panel" style={{ padding: '14px 40px', gap: 0 }}>
              <div className="muted" style={{ fontWeight: 700, letterSpacing: 2, fontSize: 14 }}>PLACE YOUR BETS · RACE STARTS IN</div>
              <div className="cond gold" style={{ fontSize: 84, lineHeight: 1 }}>{snap.timeLeft}</div>
            </div>
          </div>
        )}

        {(s.phase === 'results' || s.phase === 'champion') && (
          <div className="overlay">
            <div className="glass panel" style={{ minWidth: 460 }}>
              <div className="cond gold" style={{ fontSize: 44, lineHeight: 1 }}>
                {s.phase === 'champion' ? `${player(s.champion)?.name || ''} WINS THE DERBY` : 'HEAT RESULTS'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
                {s.order.map((id, i) => (
                  <div className="row" key={id} style={{ fontSize: 20, fontWeight: 600 }}>
                    <span className="chip"><span className="dot" style={{ background: player(id)?.color }} />{ordinal(i + 1)} · {player(id)?.name}</span>
                    <span className="muted" style={{ fontSize: 15 }}>
                      {s.phase === 'results' && i < 2 ? 'Advances' : ''}{i === 0 ? ' +5 canes' : i === 1 ? ' +2 canes' : ''}
                    </span>
                  </div>
                ))}
              </div>
              {s.phase === 'results' ? (
                <button className="btn" onClick={() => nextHeat(s, Date.now())}>Next race</button>
              ) : (
                <button className="btn" onClick={() => backToLobby(s)}>New tournament</button>
              )}
            </div>
          </div>
        )}

        <div className="glass ticker">
          <div className="cond gold" style={{ fontSize: 18, letterSpacing: 1.5 }}>TRACKSIDE</div>
          <div style={{ fontWeight: 600 }}>{s.feed}</div>
          {caneBoard.length > 0 && (
            <div className="muted">
              Candy canes: {caneBoard.map(([id, n]) => `${player(id)?.name || '?'} ${n}`).join(' · ')}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
