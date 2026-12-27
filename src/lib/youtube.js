let api;
export function loadYouTube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  api ||= new Promise((resolve) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(s);
  });
  return api;
}

export function parseVideoId(url) {
  const m = String(url).trim().match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/);
  return m ? m[1] : /^[\w-]{11}$/.test(url.trim()) ? url.trim() : null;
}

// Reproduce [start, end] y avisa cuando el video de verdad empieza (tras el buffering).
export function playSegment(player, start, end, { muted = true, onStart, onTick, onEnd, onFail } = {}) {
  let started = false, landed = false;
  const t0 = Date.now();
  muted ? player.mute() : player.unMute();
  player.seekTo(start, true);
  player.playVideo();
  const stop = () => { clearInterval(timer); player.pauseVideo(); };
  const timer = setInterval(() => {
    const t = player.getCurrentTime();
    const state = player.getPlayerState();
    if (!landed && t >= start - 3 && t < start + 1.5) landed = true;
    if (!started) {
      if (landed && state === 1 && t >= start - 0.05) { started = true; onStart?.(); }
      else if (Date.now() - t0 > 12000) { stop(); onFail?.(); }
      return;
    }
    onTick?.(t);
    if (t >= end || state === 0) { stop(); onEnd?.(); }
  }, 30);
  return stop;
}
