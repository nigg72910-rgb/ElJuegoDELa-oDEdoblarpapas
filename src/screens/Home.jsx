import { useState } from 'react';
import { audioCtx } from '../lib/audio.js';

const AVATARS = ['🎤', '🦊', '🐱', '👻', '🤖', '🐸', '🦄', '😈', '🐤', '👽'];

export default function Home({ join, error }) {
  const [name, setName] = useState(localStorage.getItem('nombre') || '');
  const [avatar, setAvatar] = useState('🎤');
  const [code, setCode] = useState('');
  const go = (extra) => {
    audioCtx();
    localStorage.setItem('nombre', name);
    join({ name: name.trim() || 'Actor', avatar, ...extra });
  };
  return (
    <div className="card entrar mx-auto max-w-md space-y-4">
      <p className="text-center text-cian">Dobla escenas con tus amigos y vean el estreno juntos.</p>
      <input className="input" maxLength={16} placeholder="Tu apodo" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="flex flex-wrap justify-center gap-2">
        {AVATARS.map((a) => (
          <button key={a} aria-pressed={a === avatar} onClick={() => setAvatar(a)} className={`rounded-xl p-2 text-2xl ${a === avatar ? 'bg-rosa scale-110' : 'bg-noche'}`}>{a}</button>
        ))}
      </div>
      <button className="btn-rosa w-full" onClick={() => go({ create: true })}>Crear sala</button>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); go({ code }); }}>
        <input className="input text-center font-titulo uppercase tracking-widest" maxLength={4} placeholder="CÓDIGO" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        <button className="btn-cian" disabled={code.length !== 4}>Unirse</button>
      </form>
      <button className="btn-ghost w-full" onClick={() => go({ create: true, solo: true })}>🧪 Probar solo (sala y micrófono)</button>
      {error && <p className="text-center text-sol">{error}</p>}
    </div>
  );
}
