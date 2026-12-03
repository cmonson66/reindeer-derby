'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Deer from '@/components/Deer';

export default function Home() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const clean = code.trim().toUpperCase();
  return (
    <main className="phone">
      <div className="stars" />
      <div className="snow" />
      <div className="col" style={{ justifyContent: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Deer color="#C8323A" width={180} className="bob" />
        </div>
        <h1 className="cond" style={{ fontSize: 52, margin: 0, textAlign: 'center', lineHeight: 1 }}>SAVE CHRISTMAS</h1>
        <p className="muted" style={{ textAlign: 'center', margin: 0 }}>
          Seven challenges between the North Pole and home. The TV is the stage and every phone is a controller.
        </p>
        <div className="glass card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <label htmlFor="code" style={{ fontWeight: 700 }}>Join with a room code</label>
          <input
            id="code" className="field" value={code} maxLength={4} autoCapitalize="characters"
            placeholder="ABCD" onChange={(e) => setCode(e.target.value)}
          />
          <button className="btn" disabled={clean.length !== 4} onClick={() => router.push('/play/' + clean)}>
            Join the adventure
          </button>
        </div>
        <button className="btn red" onClick={() => router.push('/tv')}>Host on this screen (TV)</button>
      </div>
    </main>
  );
}
