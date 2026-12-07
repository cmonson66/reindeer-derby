'use client';
import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '@/lib/supabase';
import { INTRO_MS, Input, ordinal, roomCode } from '@/lib/game';
import { GAMES } from '@/lib/games';
import { admit, advance, backToLobby, currentGame, newSim, onInput, Sim, snapshot, startAdventure, startCountdown, startTutorial, step } from '@/lib/host';
import Scene from '@/components/Scene';
import TvGame from '@/components/TvGames';
import TutorialPanel from '@/components/TutorialPanel';
import { Announcer, englishVoices, isNatural, voiceLabel } from '@/lib/voice';
import { Sleigh } from '@/components/Sprites';

// Where each stop sits on the map, left to right across the snow.
const stopXY = (i: number, n: number) => ({ x: 110 + (i * 1060) / Math.max(1, n - 1), y: i % 2 === 0 ? 400 : 510 });

export default function TV() {
  const [code, setCode] = useState('');
  const [origin, setOrigin] = useState('');
  const [scale, setScale] = useState(1);
  const [voice, setVoice] = useState(false);
  const [, setTick] = useState(0);
  const g = useRef<Sim>(newSim());
  const voiceRef = useRef(false);
  const announcer = useRef(new Announcer());
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceName, setVoiceName] = useState('');
  const toggleRef = useRef<() => void>(() => {});

  useEffect(() => {
    setCode(roomCode());
    setOrigin(window.location.origin);
    const fit = () => setScale(Math.min(window.innerWidth / 1280, window.innerHeight / 720));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  // The main action for the current screen, also bound to Enter and Space.
  const primary = () => {
    const s = g.current;
    const now = Date.now();
    if (s.phase === 'lobby') startAdventure(s, now);
    else if (s.phase === 'map') startTutorial(s, now);
    else if (s.phase === 'tutorial') startCountdown(s, now);
    else if (s.phase === 'results') advance(s, now);
    else if (s.phase === 'finale') backToLobby(s);
  };

  // Browsers load their voice list late, so keep listening for it. The best voice is picked
  // automatically, and a voice chosen from the menu is remembered on this computer.
  useEffect(() => {
    const load = () => {
      const list = englishVoices();
      setVoices(list);
      let saved = '';
      try { saved = localStorage.getItem('derby-voice') || ''; } catch {}
      const pick = list.find((v) => v.name === saved) || list[0];
      if (pick) {
        announcer.current.voiceName = pick.name;
        setVoiceName(pick.name);
      }
    };
    load();
    try { window.speechSynthesis.addEventListener('voiceschanged', load); } catch {}
    return () => { try { window.speechSynthesis.removeEventListener('voiceschanged', load); } catch {} };
  }, []);

  const chooseVoice = (name: string) => {
    announcer.current.voiceName = name;
    setVoiceName(name);
    try { localStorage.setItem('derby-voice', name); } catch {}
    announcer.current.stop();
    announcer.current.say('This is your announcer. Grandma takes the lead!');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); primary(); }
      if (e.key === 'a' || e.key === 'A') toggleRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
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
          admit(s, p);
        })
      );
      s.players.forEach((p) => { if (!seen.has(p.id)) p.online = false; });
    });
    ch.on('broadcast', { event: 'input' }, ({ payload }) => onInput(s, payload as Input, Date.now()));
    ch.subscribe((status) => { ready = status === 'SUBSCRIBED'; });

    let raf = 0;
    let last = Date.now();
    let lastSend = 0;
    let spoken = '';
    const loop = () => {
      const now = Date.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      step(s, now, dt);
      const every = s.phase === 'play' ? 200 : s.phase === 'intro' || s.phase === 'tutorial' || s.phase === 'lobby' ? 500 : 1000;
      if (ready && now - lastSend >= every) {
        lastSend = now;
        ch.send({ type: 'broadcast', event: 'state', payload: snapshot(s, now) });
      }
      if (voiceRef.current && s.feed !== spoken) {
        spoken = s.feed;
        announcer.current.say(s.feed);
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

  const s = g.current;
  const now = Date.now();
  const def = currentGame(s);
  const joinUrl = origin && code ? `${origin}/play/${code}` : '';
  const players = [...s.players.values()];
  const online = players.filter((p) => p.online);
  const player = (id: string) => s.players.get(id);
  const totals = Object.entries(s.totals).sort((a, b) => b[1] - a[1]);
  const introLeft = Math.max(0, Math.ceil((INTRO_MS - (now - s.phaseAt)) / 1000));
  const timeLeft = s.phase === 'play' && s.state?.endAt ? Math.max(0, Math.ceil((s.state.endAt - now) / 1000)) : 0;
  const isLast = s.stop === GAMES.length - 1;
  const toggleVoice = () => {
    voiceRef.current = !voiceRef.current;
    setVoice(voiceRef.current);
    // Speaking inside the click is what lets the browser allow speech later.
    announcer.current.stop();
    if (voiceRef.current) announcer.current.say("Announcer on. Let's save Christmas!");
  };

  toggleRef.current = toggleVoice;

  return (
    <main className="tv-wrap">
      <div className="stage" style={{ transform: `scale(${scale})` }}>
        <Scene finish={s.phase === 'play' && def.id === 'derby'} />

        {s.phase === 'play' && <TvGame id={def.id} s={s.state} players={s.players} now={now} />}

        {s.phase === 'map' && (
          <>
            <svg width="1280" height="720" style={{ position: 'absolute', left: 0, top: 0 }} aria-hidden="true">
              <polyline
                points={GAMES.map((_, i) => { const p = stopXY(i, GAMES.length); return `${p.x},${p.y}`; }).join(' ')}
                fill="none" stroke="#5B7FB5" strokeWidth="5" strokeDasharray="4 14" strokeLinecap="round"
              />
            </svg>
            {GAMES.map((gm, i) => {
              const p = stopXY(i, GAMES.length);
              const state = i < s.stop ? 'done' : i === s.stop ? 'now' : 'todo';
              return (
                <div key={gm.id}>
                  <div className="stopdot" style={{ left: p.x, top: p.y, background: state === 'done' ? '#2F8F5B' : state === 'now' ? '#F5C451' : '#0E1B33', color: state === 'now' ? '#0E1B33' : '#fff' }}>{i + 1}</div>
                  <div className="stoplabel" style={{ left: p.x, top: p.y + 24, color: '#0E1B33' }}>
                    <div className="cond" style={{ fontSize: 20, lineHeight: 1.1 }}>{gm.place.toUpperCase()}</div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{gm.title}</div>
                  </div>
                </div>
              );
            })}
            <div className="sway" style={{ position: 'absolute', left: stopXY(s.stop, GAMES.length).x - 60, top: stopXY(s.stop, GAMES.length).y - 92 }}>
              <Sleigh size={120} />
            </div>
          </>
        )}

        <div className="snow" />
        <div className="vignette" />

        <div className="hud">
          <div className="glass" style={{ padding: '10px 18px', display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ background: '#C8323A', borderRadius: 6, padding: '4px 10px', fontSize: 13, fontWeight: 700, letterSpacing: 1.5 }}>LIVE</div>
            <div>
              <div className="cond" style={{ fontSize: 34, lineHeight: 1, letterSpacing: 1 }}>SAVE CHRISTMAS</div>
              <div className="muted" style={{ fontSize: 14, fontWeight: 500 }}>
                {s.phase === 'lobby' ? 'A family adventure in seven challenges' : `Stop ${s.stop + 1} of ${GAMES.length} · ${def.title}`}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
              <button className="iconbtn" onClick={toggleVoice} aria-pressed={voice}>Announcer: {voice ? 'On' : 'Off'}</button>
              {voice && voices.length > 0 && (
                <select className="iconbtn" aria-label="Announcer voice" value={voiceName} style={{ maxWidth: 230 }}
                  onChange={(e) => chooseVoice(e.target.value)} onKeyDown={(e) => e.stopPropagation()}>
                  {voices.map((v) => <option key={v.name} value={v.name} style={{ color: '#000' }}>{voiceLabel(v)}</option>)}
                </select>
              )}
              {voice && !voices.some(isNatural) && (
                <div className="glass" style={{ padding: '6px 10px', fontSize: 12, maxWidth: 230, borderRadius: 10 }}>
                  For a human-sounding voice, open this page in Microsoft Edge.
                </div>
              )}
            </div>
            {s.phase === 'play' && timeLeft > 0 && (
              <div className="glass" style={{ padding: '8px 18px', textAlign: 'center' }}>
                <div className="muted" style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.5 }}>TIME LEFT</div>
                <div className="cond gold" style={{ fontSize: 40, lineHeight: 1 }}>0:{String(Math.min(59, timeLeft)).padStart(2, '0')}</div>
              </div>
            )}
            {s.phase !== 'lobby' && joinUrl && (
              <div className="glass" style={{ padding: '8px 14px 8px 8px', display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ background: '#fff', padding: 4, borderRadius: 6, lineHeight: 0 }}><QRCodeSVG value={joinUrl} size={48} /></div>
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: 470 }}>
                <div className="cond" style={{ fontSize: 44, lineHeight: 1 }}>SCAN TO JOIN THE ADVENTURE</div>
                <div className="muted" style={{ fontSize: 17 }}>
                  Or open <b style={{ color: '#fff' }}>{origin.replace(/^https?:\/\//, '')}</b> and enter room <b className="gold">{code}</b>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, minHeight: 40 }}>
                  {online.length === 0 && <span className="muted">Waiting for players…</span>}
                  {online.map((p) => (
                    <span className="chip" key={p.id}><span className="dot" style={{ background: p.color }} />{p.name}</span>
                  ))}
                </div>
                <button className="btn" disabled={online.length === 0} onClick={primary}>
                  Start the adventure ({online.length} {online.length === 1 ? 'player' : 'players'})
                </button>
              </div>
            </div>
          </div>
        )}

        {s.phase === 'map' && (
          <div className="overlay" style={{ alignItems: 'flex-start', paddingTop: 112 }}>
            <div className="glass panel" style={{ flexDirection: 'row', gap: 24, padding: '14px 24px' }}>
              <div>
                <div className="muted" style={{ fontWeight: 700, letterSpacing: 2, fontSize: 13 }}>NEXT STOP · {def.place.toUpperCase()}</div>
                <div className="cond gold" style={{ fontSize: 40, lineHeight: 1 }}>{def.title.toUpperCase()}</div>
              </div>
              <button className="btn" onClick={primary}>Show how to play</button>
            </div>
          </div>
        )}

        {s.phase === 'tutorial' && (
          <TutorialPanel title={def.title} place={def.place} steps={def.steps} players={online} ready={[...s.ready]} onStart={primary} />
        )}

        {s.phase === 'intro' && (
          <div className="overlay">
            <div className="glass panel" style={{ padding: '20px 56px', gap: 4 }}>
              <div className="cond gold" style={{ fontSize: 44, lineHeight: 1 }}>{def.title.toUpperCase()}</div>
              <div className="muted" style={{ fontWeight: 700, letterSpacing: 2 }}>PHONES UP · STARTING IN</div>
              <div className="cond" style={{ fontSize: 130, lineHeight: 1 }}>{introLeft}</div>
            </div>
          </div>
        )}

        {s.phase === 'results' && (
          <div className="overlay">
            <div className="glass panel" style={{ minWidth: 520 }}>
              <div className="cond gold" style={{ fontSize: 40, lineHeight: 1, textAlign: 'center' }}>{s.note.toUpperCase()}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: '100%' }}>
                {s.order.slice(0, 8).map((id, i) => (
                  <div className="row" key={id} style={{ fontSize: 19, fontWeight: 600 }}>
                    <span className="chip"><span className="dot" style={{ background: player(id)?.color }} />{ordinal(i + 1)} · {player(id)?.name}</span>
                    <span><b className="gold">+{s.points[id] || 0}</b> <span className="muted" style={{ fontSize: 15 }}>· {s.totals[id] || 0} total</span></span>
                  </div>
                ))}
              </div>
              <button className="btn" onClick={primary}>{isLast ? 'See the final standings' : 'Back to the map'}</button>
            </div>
          </div>
        )}

        {s.phase === 'finale' && (
          <div className="overlay">
            <div className="glass panel" style={{ minWidth: 560 }}>
              <div className="muted" style={{ fontWeight: 700, letterSpacing: 2 }}>
                {s.won ? 'CHRISTMAS IS SAVED' : 'THE COAL KING GOT AWAY WITH IT'}
              </div>
              <div className="cond gold" style={{ fontSize: 52, lineHeight: 1, textAlign: 'center' }}>
                {(player(s.champion)?.name || '').toUpperCase()} IS THE CANDY CANE CHAMPION
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: '100%' }}>
                {totals.slice(0, 10).map(([id, n], i) => (
                  <div className="row" key={id} style={{ fontSize: 19, fontWeight: 600 }}>
                    <span className="chip"><span className="dot" style={{ background: player(id)?.color }} />{ordinal(i + 1)} · {player(id)?.name}</span>
                    <b className="gold">{n} candy canes</b>
                  </div>
                ))}
              </div>
              <button className="btn" onClick={primary}>Play again</button>
            </div>
          </div>
        )}

        <div className="glass ticker">
          <div className="cond gold" style={{ fontSize: 18, letterSpacing: 1.5 }}>TRACKSIDE</div>
          <div style={{ fontWeight: 600 }}>{s.feed}</div>
          {totals.length > 0 && s.phase !== 'finale' && (
            <div className="muted">Candy canes: {totals.slice(0, 3).map(([id, n]) => `${player(id)?.name || '?'} ${n}`).join(' · ')}</div>
          )}
        </div>
      </div>
    </main>
  );
}
