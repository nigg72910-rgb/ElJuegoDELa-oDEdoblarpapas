import { useEffect, useRef, useState } from 'react';
import YouTubePlayer from '../components/YouTubePlayer.jsx';
import Players from '../components/Players.jsx';
import { socket } from '../lib/socket.js';
import { audioCtx, beep, playBuffer, TAIL } from '../lib/audio.js';
import { playSegment } from '../lib/youtube.js';

export default function Premiere({ state, isHost, send, takes }) {
  const { scene, players } = state;
  const [player, setPlayer] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | playing | blocked | done
  const [time, setTime] = useState(scene.start);
  const stop = useRef(() => {});

  async function play() {
    stop.current();
    audioCtx();
    const buffers = {};
    await Promise.all(Object.entries(takes.current).map(async ([id, t]) => (buffers[id] = await t.buffer)));
    const fired = new Set(), sources = [], finished = [];
    let cancelled = false;
    const silence = () => sources.forEach((s) => { try { s.stop(); } catch {} });
    const stopVideo = playSegment(player, scene.start, scene.end, {
      onStart: () => setStatus('playing'),
      onTick: (t) => {
        setTime(t);
        for (const l of scene.lines) {
          if (!fired.has(l.id) && buffers[l.id] && t >= l.start && t < l.end) {
            fired.add(l.id);
            finished.push(new Promise((res) => sources.push(playBuffer(buffers[l.id], t - l.start, res))));
          }
        }
      },
      // Espera a que termine la última voz antes de pasar a votar.
      onEnd: async () => {
        setStatus('done');
        await Promise.race([Promise.all(finished), new Promise((r) => setTimeout(r, TAIL * 1000 + 3000))]);
        setTimeout(() => !cancelled && send('watched'), 1000);
      },
      onFail: () => setStatus('blocked'),
    });
    stop.current = () => { cancelled = true; stopVideo(); silence(); };
  }

  useEffect(() => {
    if (!player) return;
    const onGo = () => { beep(880, 0.3); play(); };
    socket.on('go', onGo);
    send('loaded');
    return () => { socket.off('go', onGo); stop.current(); };
  }, [player]);

  const line = status === 'playing' ? scene.lines.find((l) => time >= l.start && time < l.end) : null;
  const take = line && takes.current[line.id];
  const actor = players.find((p) => p.id === take?.playerId);

  return (
    <div className="space-y-4">
      <h2 className="titulo text-center text-2xl">¡Estreno en vivo!</h2>
      <YouTubePlayer videoId={scene.videoId} start={scene.start} onReady={setPlayer}>
        {status === 'loading' && <div className="absolute inset-0 grid place-items-center bg-noche/80 font-titulo text-cian">Preparando la función…</div>}
        {status === 'blocked' && <div className="absolute inset-0 grid place-items-center bg-noche/90"><button className="btn-rosa" onClick={play}>▶ Toca para ver</button></div>}
      </YouTubePlayer>
      <div className="card min-h-[6rem] text-center">
        {line && <><div className="text-rosa">{actor ? `${actor.avatar} ${actor.name} como ${line.character}` : `${line.character} (sin voz)`}</div><p className="text-2xl font-bold">{line.text}</p></>}
      </div>
      <Players state={state} speaking={actor?.id} badge={(p) => (actor?.id === p.id ? '🔊 hablando' : '🍿')} />
      {isHost && <button className="text-sm underline opacity-70" onClick={() => send('skip')}>Saltar a la votación</button>}
    </div>
  );
}
