import { useEffect, useRef, useState } from 'react';
import { loadYouTube } from '../lib/youtube.js';

export default function YouTubePlayer({ videoId, start = 0, controls = false, onReady, children }) {
  const box = useRef(null);
  const ready = useRef(onReady);
  ready.current = onReady;
  const [error, setError] = useState('');

  useEffect(() => {
    let player, dead = false;
    setError('');
    loadYouTube().then((YT) => {
      if (dead) return;
      const el = document.createElement('div');
      box.current.replaceChildren(el);
      player = new YT.Player(el, {
        videoId, width: '100%', height: '100%',
        playerVars: { controls: controls ? 1 : 0, rel: 0, playsinline: 1, disablekb: 1, start: Math.floor(start) },
        events: {
          onReady: () => !dead && ready.current?.(player),
          onError: () => setError('YouTube no permite reproducir este video aquí. Elige otro o pega un enlace distinto.'),
        },
      });
    });
    return () => { dead = true; player?.destroy?.(); };
  }, [videoId, controls]);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl border-2 border-rosa bg-black shadow-[0_0_30px_#ff2e9a55]">
      <div ref={box} className="absolute inset-0 [&>iframe]:h-full [&>iframe]:w-full" />
      {!controls && <div className="absolute inset-0" />}
      {error && <div className="absolute inset-0 grid place-items-center bg-noche/95 p-4 text-center text-sol">{error}</div>}
      {children}
    </div>
  );
}
