import { useState } from 'react';
import Players from '../components/Players.jsx';
import ScriptEditor from '../components/ScriptEditor.jsx';

export default function Roles({ state, me, isHost, send }) {
  const [editing, setEditing] = useState(false);
  const { scene, assignments, players } = state;
  const characters = [...new Set(scene.lines.map((l) => l.character))];
  const count = (id) => Object.values(assignments).filter((x) => x === id).length;
  const who = (id) => players.find((p) => p.id === id);

  return (
    <div className="space-y-4">
      <Players state={state} badge={(p) => `${count(p.id)} líneas`} />
      <h2 className="titulo">Elige tu personaje o líneas sueltas</h2>
      <div className="flex flex-wrap gap-2">
        {characters.map((c) => (
          <button key={c} className="btn-cian" onClick={() => send('claim', { lineIds: scene.lines.filter((l) => l.character === c).map((l) => l.id) })}>Soy {c}</button>
        ))}
        {isHost && <button className="btn-ghost" onClick={() => send('split')}>🎲 Repartir solo</button>}
        <button className="btn-ghost" onClick={() => setEditing(!editing)}>📝 Editar guion</button>
      </div>
      {editing && <ScriptEditor scene={scene} onSave={(s) => send('scene', s)} onClose={() => setEditing(false)} />}
      <ul className="space-y-2">
        {scene.lines.map((l) => {
          const owner = who(assignments[l.id]);
          return (
            <li key={l.id}>
              <button disabled={owner && owner.id !== me} onClick={() => send('claim', { lineIds: [l.id] })}
                className={`card flex w-full items-center gap-3 !p-3 text-left ${owner?.id === me ? 'brillo' : ''} disabled:opacity-60`}>
                <span className="text-2xl">{owner?.avatar || '➕'}</span>
                <span className="flex-1"><b className="text-rosa">{l.character}</b> <span className="text-xs text-cian">{l.start}s–{l.end}s</span><br />{l.text}</span>
                <span className="text-sm">{owner?.name || 'libre'}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex gap-2">
        {isHost ? (
          <>
            <button className="btn-ghost" onClick={() => send('toLobby')}>← Lobby</button>
            <button className="btn-rosa flex-1" disabled={!Object.keys(assignments).length} onClick={() => send('toRecording')}>¡Al estudio! 🎙️</button>
          </>
        ) : <p>El anfitrión abre el estudio cuando estén listos.</p>}
      </div>
    </div>
  );
}
