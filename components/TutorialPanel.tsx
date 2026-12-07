import { Player } from '@/lib/game';

type Props = {
  title: string;
  place: string;
  steps: [string, string][];
  players: Player[];
  ready: string[];
  onStart: () => void;
};

// The how-to-play screen the TV shows before each challenge.
export default function TutorialPanel({ title, place, steps, players, ready, onStart }: Props) {
  const readyCount = players.filter((p) => ready.includes(p.id)).length;
  return (
    <div className="overlay" style={{ alignItems: 'flex-start', paddingTop: 104 }}>
      <div className="glass panel" style={{ width: 1180, padding: '20px 28px', gap: 14, alignItems: 'stretch' }}>
        <div className="row">
          <div>
            <div className="muted" style={{ fontWeight: 700, letterSpacing: 2, fontSize: 13 }}>HOW TO PLAY · {place.toUpperCase()}</div>
            <div className="cond gold" style={{ fontSize: 48, lineHeight: 1 }}>{title.toUpperCase()}</div>
          </div>
          <button className="btn" onClick={onStart}>{readyCount === players.length && players.length > 0 ? 'Start' : 'Start without waiting'}</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`, gap: 14 }}>
          {steps.map(([head, text], i) => (
            <div key={head} style={{ background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.18)', borderRadius: 14, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="cond" style={{ width: 38, height: 38, borderRadius: '50%', background: '#F5C451', color: '#0E1B33', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flex: 'none' }}>{i + 1}</div>
                <div className="cond" style={{ fontSize: 28, lineHeight: 1 }}>{head.toUpperCase()}</div>
              </div>
              <div style={{ fontSize: 19, lineHeight: 1.35 }}>{text}</div>
            </div>
          ))}
        </div>
        <div>
          <div className="muted" style={{ fontWeight: 700, letterSpacing: 1.5, fontSize: 13, marginBottom: 6 }}>
            TAP "I'M READY" ON YOUR PHONE · {readyCount} OF {players.length} READY
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {players.map((p) => {
              const ok = ready.includes(p.id);
              return (
                <span className="chip" key={p.id} style={{ background: ok ? '#1F6E46' : undefined, opacity: ok ? 1 : 0.75 }}>
                  <span className="dot" style={{ background: p.color }} />{p.name} · {ok ? 'Ready' : 'Reading'}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
