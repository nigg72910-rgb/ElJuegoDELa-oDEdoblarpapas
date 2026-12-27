let ctx;
export function audioCtx() {
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function beep(freq = 660, secs = 0.15) {
  const c = audioCtx();
  const o = c.createOscillator();
  const g = c.createGain();
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.2, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + secs);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + secs);
}
export const getMic = () =>
  navigator.mediaDevices?.getUserMedia
    ? navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } })
    : Promise.reject(new Error('El micrófono solo funciona en http://localhost o en un enlace https://'));

export function createRecorder(stream) {
  const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find((t) => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(stream, { ...(mime && { mimeType: mime }), audioBitsPerSecond: 32000 });
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((res) => (rec.onstop = () => res(new Blob(chunks, { type: rec.mimeType }))));
  return {
    start: () => rec.start(),
    stop: () => { if (rec.state !== 'inactive') rec.stop(); return done; },
  };
}
export const decode = (arrayBuffer) => audioCtx().decodeAudioData(arrayBuffer.slice(0));
export function playBuffer(buffer, offset = 0, onended) {
  const c = audioCtx();
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.connect(c.destination);
  if (onended) src.onended = onended;
  src.start(0, Math.min(offset, buffer.duration));
  return src;
}

// Segundos extra que se graban para no cortar el final de la frase.
export const TAIL = 1;
