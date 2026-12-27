import { useEffect } from 'react';
import confetti from 'canvas-confetti';
import Players from '../components/Players.jsx';

export default function Results({ state, me, isHost, send }) {
  const { players, votes, assignments } = state;
  const actors = players.filter((p) => Object.values(assignments).includes(p.id));
  const online = players.filter((p) => p.connected);
  const others = actors.filter((p) => p.id !== me || online.length === 1);
  const done = online.every((p) => votes[p.id] || !actors.some((a) => a.id !== p.id || online.length === 1));
  const tally = actors.map((p) => ({ ...p, n: Object.values(votes).filter((v) => v === p.id).length })).sort((a, b) => b.n - a.n);
  const winners = tally.filter((p) => p.n === tally[0]?.n && p.n > 0);

  useEffect(() => {
    if (!done) return;
    confetti({ particleCount: 180, spread: 100, origin: { y: 0.6 }, colors: ['#ff2e9a', '#22e6ff', '#ffe14a'] });
  }, [done]);

  return (
    <div className="space-y-4 text-center">
      {!done ? (
        <div className="card space-y-3">
          <h2 className="titulo text-2xl">Vota la mejor actuación</h2>
          {votes[me] || !others.length ? <p>Voto registrado. Esperando a los demás…</p> : (
            <div className="flex flex-wrap justify-center gap-3">
              {others.map((p) => <button key={p.id} className="btn-cian text-lg" onClick={() => send('vote', { target: p.id })}>{p.avatar} {p.name}</button>)}
            </div>
          )}
        </div>
      ) : (
        <div className="card entrar">
          <h2 className="titulo text-2xl">{winners.length > 1 ? '¡Empate de estrellas!' : '¡Mejor doblaje!'}</h2>
          <div className="my-4 flex justify-center gap-8">
            {winners.map((p) => <div key={p.id}><div className="latido text-7xl">{p.avatar}</div><div className="font-titulo text-xl">{p.name}</div><div className="text-cian">{p.n} voto(s)</div></div>)}
          </div>
        </div>
      )}
      <div className="flex justify-center"><Players state={state} badge={(p) => `🏆 ${p.score} en total`} /></div>
      {isHost ? (
        <div className="flex flex-wrap justify-center gap-3">
          <button className="btn-ghost" onClick={() => send('replay')}>👀 Ver otra vez</button>
          <button className="btn-sol" onClick={() => send('toRoles')}>🔁 Repetir escena</button>
          <button className="btn-rosa" onClick={() => send('toLobby')}>Siguiente video →</button>
        </div>
      ) : <p>El anfitrión decide qué sigue.</p>}
    </div>
  );
}
