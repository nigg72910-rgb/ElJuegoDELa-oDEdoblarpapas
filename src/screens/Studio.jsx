import { useEffect, useRef, useState } from 'react';
import YouTubePlayer from '../components/YouTubePlayer.jsx';
import MicVisualizer from '../components/MicVisualizer.jsx';
import Players from '../components/Players.jsx';
import { audioCtx, beep, createRecorder, decode, getMic, playBuffer, TAIL } from '../lib/audio.js';
import { playSegment } from '../lib/youtube.js';

export default function Studio({ state, me, isHost, send, sendTake, takes }) {
  const { scene, assignments, ready } = state;
  const mine = scene.lines.filter((l) => assignments[l.id] === me);
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState('idle'); // idle | ref | count | wait | rec | review
  const [count, setCount] = useState(3);
  const [progress, setProgress] = useState(0);
  const [blob, setBlob] = useState(null);
  const [stream, setStream] = useState(null);
  const [player, setPlayer] = useState(null);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const job = useRef({ cancel: () => {} });
  const line = mine[Math.min(index, mine.length - 1)];

  useEffect(() => {
    let s, dead = false;
    getMic().then((m) => { if (dead) return m.getTracks().forEach((t) => t.stop()); s = m; setStream(m); })
      .catch((e) => setError(e.name === 'NotAllowedError' ? 'Permite el micrófono en el navegador y recarga la página.' : e.message));
    return () => { dead = true; job.current.cancel(); s?.getTracks().forEach((t) => t.stop()); };
  }, []);

  const track = (t) => setProgress(Math.min(1, Math.max(0, (t - line.start) / (line.end - line.start))));
  const fail = () => { setMode('idle'); setError('El video no arrancó. Toca el botón otra vez.'); };
  const stopJob = () => { job.current.cancel(); job.current = { cancel: () => {} }; };

  function reference() {
    stopJob(); setError(''); setMode('ref'); setProgress(0);
    const cancel = playSegment(player, line.start, line.end + TAIL, { muted: false, onTick: track, onEnd: () => setMode('idle'), onFail: fail });
    job.current = { cancel };
  }

  async function record() {
    stopJob(); audioCtx(); setError(''); setBlob(null); setProgress(0); setMode('count');
    let cancelled = false, stopVideo = () => {}, rec;
    job.current = { cancel: () => { cancelled = true; stopVideo(); rec?.stop(); } };
    for (let n = 3; n > 0; n--) {
      setCount(n); beep(520);
      await new Promise((r) => setTimeout(r, 800));
      if (cancelled) return;
    }
    beep(1040, 0.1);
    setMode('wait');
    rec = createRecorder(stream);
    stopVideo = playSegment(player, line.start, line.end + TAIL, {
      onStart: () => { rec.start(); setMode('rec'); },
      onTick: track,
      onEnd: async () => { const b = await rec.stop(); if (!cancelled) { setBlob(b); setMode('review'); } },
      onFail: fail,
    });
  }

  async function listen() {
    stopJob();
    const buffer = await decode(await blob.arrayBuffer());
    let src;
    const stopVideo = playSegment(player, line.start, line.end + TAIL, { onStart: () => (src = playBuffer(buffer)), onTick: track });
    job.current = { cancel: () => { stopVideo(); try { src?.stop(); } catch {} } };
  }

  async function accept() {
    stopJob(); setError(''); setSending(true);
    const audio = await blob.arrayBuffer();
    takes.current[line.id] = { playerId: me, buffer: decode(audio).catch(() => null) };
    const sent = await sendTake({ lineId: line.id, audio, mime: blob.type });
    setSending(false);
    if (!sent) return setError('No se envió tu toma por la conexión lenta. Pulsa Listo otra vez.');
    setBlob(null); setMode('idle'); setProgress(0);
    if (index + 1 < mine.length) setIndex(index + 1);
  }

  const badge = (p) => ready[p.id] ? '✅ listo' : Object.values(assignments).includes(p.id) ? '🎙️ grabando…' : '🍿 de público';
  const waiting = !mine.length || ready[me];
  const busy = sending || ['count', 'wait', 'rec'].includes(mode);

  return (
    <div className="space-y-4">
      <Players state={state} badge={badge} />
      {waiting ? (
        <div className="card text-center">
          <p className="titulo text-xl">{mine.length ? '¡Tus tomas están listas!' : 'Hoy te toca ser público'}</p>
          <p>El estreno empieza cuando todos terminen.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-[3fr_2fr]">
          <div className="space-y-3">
            <YouTubePlayer videoId={scene.videoId} start={line.start} onReady={setPlayer}>
              {mode === 'count' && <div className="absolute inset-0 grid place-items-center bg-noche/70 font-titulo text-8xl text-sol"><span key={count} className="latido">{count}</span></div>}
              {mode === 'rec' && <div className="absolute left-3 top-3 rounded-full bg-red-600 px-3 py-1 font-titulo text-sm">● REC</div>}
            </YouTubePlayer>
            <div className="card text-center">
              <div className="text-sm text-rosa">{line.character} · línea {index + 1} de {mine.length}</div>
              <p className="bg-clip-text text-2xl font-bold text-transparent sm:text-3xl"
                style={{ backgroundImage: `linear-gradient(90deg,#ffe14a ${progress * 100}%,#fff ${progress * 100}%)` }}>{line.text || '…'}</p>
              <div className="mt-2 h-2 rounded bg-noche"><div className="h-2 rounded bg-rosa" style={{ width: `${progress * 100}%` }} /></div>
            </div>
          </div>
          <div className="card space-y-3">
            <MicVisualizer stream={stream} />
            <p className="text-xs text-cian">{stream ? 'Habla: si la onda se mueve, tu micrófono funciona. Usa audífonos para evitar eco.' : 'Esperando permiso del micrófono…'}</p>
            <button className="btn-ghost w-full" disabled={!player || busy} onClick={reference}>👂 Escuchar original</button>
            <button className="btn-rosa w-full" disabled={!player || !stream || busy} onClick={record}>{blob ? '🔁 Regrabar' : '⏺ Grabar'}</button>
            {mode === 'review' && (
              <>
                <button className="btn-cian w-full" onClick={listen}>▶ Escuchar mi toma</button>
                <button className="btn-sol w-full" disabled={sending} onClick={accept}>{sending ? 'Enviando…' : '✅ Listo'}</button>
              </>
            )}
            {error && <p className="text-sol">{error}</p>}
          </div>
        </div>
      )}
      {isHost && <div className="flex gap-4 text-sm underline opacity-70">
        <button onClick={() => send('forcePremiere')}>Estrenar sin esperar</button>
        <button onClick={() => send('toLobby')}>Cancelar y volver al lobby</button>
      </div>}
    </div>
  );
}
