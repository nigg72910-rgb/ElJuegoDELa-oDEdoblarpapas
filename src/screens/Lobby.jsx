import { useEffect, useState } from 'react';
import library from '../data/scenes.json';
import Players from '../components/Players.jsx';
import YouTubePlayer from '../components/YouTubePlayer.jsx';
import ScriptEditor from '../components/ScriptEditor.jsx';
import { parseVideoId } from '../lib/youtube.js';
import { autoLines, fitScene, fullScene, MAX_FULL } from '../lib/scene.js';

const saved = (id) => { try { return JSON.parse(localStorage.getItem(`guion2:${id}`)); } catch { return null; } };

export default function Lobby({ state, isHost, send }) {
  const [url, setUrl] = useState('');
  const [editing, setEditing] = useState(false);
  const [player, setPlayer] = useState(null);
  const [msg, setMsg] = useState('');
  const { scene } = state;

  const choose = (s) => { if (s.videoId !== scene?.videoId) setPlayer(null); setMsg(''); send('scene', saved(s.videoId) || s); };
  const save = (s) => { localStorage.setItem(`guion2:${s.videoId}`, JSON.stringify(s)); send('scene', s); };

  function addLink(e) {
    e.preventDefault();
    const videoId = parseVideoId(url);
    if (!videoId) return setMsg('Ese enlace no parece de YouTube.');
    choose({ videoId, title: 'Video personalizado', type: 'Tu enlace', full: true, start: 0, end: 45, lines: autoLines(0, 45) });
    setUrl('');
  }

  // YouTube a veces tarda en dar la duración; se consulta hasta tenerla.
  const [duration, setDuration] = useState(0);
  useEffect(() => {
    setDuration(0);
    if (!player) return;
    const timer = setInterval(() => {
      const d = player.getDuration?.();
      if (d > 0) { setDuration(d); clearInterval(timer); }
    }, 300);
    return () => clearInterval(timer);
  }, [player]);

  useEffect(() => {
    if (!isHost || !duration || !scene) return;
    if (scene.full && duration <= MAX_FULL) send('scene', fullScene(scene, duration));
    else if (scene.full) send('scene', { ...scene, full: false });
    else if (scene.end > duration + 0.2) send('scene', fitScene(scene, scene.start, duration));
  }, [duration, scene?.videoId, scene?.full]);

  return (
    <div className="space-y-4">
      <Players state={state} badge={() => 'en el lobby'} />
      {scene && (
        <div className="grid gap-4 md:grid-cols-2">
          <YouTubePlayer key={scene.videoId} videoId={scene.videoId} start={scene.start} controls onReady={setPlayer} />
          <div className="card space-y-2">
            <h2 className="titulo">{scene.title}</h2>
            <p className="text-cian">Recorte: {scene.start}s a {scene.end}s ({Math.round(scene.end - scene.start)} s) · {scene.lines.length} líneas</p>
            {isHost ? (
              <>
                {duration > MAX_FULL && <p className="text-sm text-sol">Dura más de 5 minutos: se usa solo un fragmento.</p>}
                <p className="text-sm">Pausa el video donde empieza lo bueno y marca el inicio.</p>
                <div className="flex flex-wrap gap-2">
                  <button className="btn-sol text-sm" disabled={!player} onClick={() => save(fitScene(scene, player.getCurrentTime(), player.getDuration()))}>✂️ Empezar aquí</button>
                  <button className="btn-ghost text-sm" onClick={() => setEditing(!editing)}>📝 Editar guion</button>
                  {duration > 0 && duration <= MAX_FULL && <button className="btn-ghost text-sm" onClick={() => save(fullScene(scene, duration))}>🎬 Video completo</button>}
                  {scene.end - scene.start > 60 && <button className="btn-ghost text-sm" onClick={() => save({ ...scene, start: 0, end: 45, lines: autoLines(0, 45, [...new Set(scene.lines.map((l) => l.character))]) })}>⏱️ Solo 45 s</button>}
                </div>
                <button className="btn-rosa w-full" disabled={scene.full && !duration} onClick={() => send('toRoles')}>Elegir papeles →</button>
              </>
            ) : <p>Esperando a que el anfitrión empiece…</p>}
          </div>
        </div>
      )}
      {editing && isHost && scene && <ScriptEditor scene={scene} onSave={save} onClose={() => setEditing(false)} />}
      {isHost ? (
        <section className="space-y-3">
          <h2 className="titulo">Elige la escena</h2>
          <form className="flex gap-2" onSubmit={addLink}>
            <input className="input" placeholder="…o pega un link de YouTube" value={url} onChange={(e) => setUrl(e.target.value)} />
            <button className="btn-cian">Usar</button>
          </form>
          {msg && <p className="text-sol">{msg}</p>}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {library.map((s) => (
              <button key={s.videoId} onClick={() => choose(s)} className={`card !p-2 text-left transition hover:scale-105 ${scene?.videoId === s.videoId ? 'brillo' : ''}`}>
                <img src={`https://i.ytimg.com/vi/${s.videoId}/mqdefault.jpg`} alt="" className="aspect-video w-full rounded-lg bg-noche object-cover" />
                <div className="mt-1 text-sm font-bold leading-tight">{s.title}</div>
                <div className="text-xs text-rosa">{s.type}</div>
              </button>
            ))}
          </div>
        </section>
      ) : !scene && <p className="card">El anfitrión está eligiendo escena…</p>}
    </div>
  );
}
