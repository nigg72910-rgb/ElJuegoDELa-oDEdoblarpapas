const r1 = (n) => Math.round(n * 10) / 10;

export function autoLines(start, end, characters = ['Voz 1', 'Voz 2'], n = Math.min(40, Math.max(6, Math.round((end - start) / 8)))) {
  const step = (end - start) / n;
  return Array.from({ length: n }, (_, i) => ({
    id: `l${i + 1}`, start: r1(start + i * step), end: r1(start + (i + 1) * step - 0.4),
    character: characters[i % characters.length], text: `(${characters[i % characters.length]}: improvisa o escribe tu guion)`,
  }));
}

// Mueve el recorte conservando textos y ritmo; si el video es corto, comprime las líneas.
export function fitScene(scene, newStart, duration) {
  const len = scene.end - scene.start;
  const size = duration ? Math.min(len, Math.floor(duration * 10) / 10) : len;
  const start = r1(Math.max(0, duration ? Math.min(newStart, duration - size) : newStart));
  const k = size / len;
  const move = (t) => r1(start + (t - scene.start) * k);
  return { ...scene, start, end: r1(start + size), lines: scene.lines.map((l) => ({ ...l, start: move(l.start), end: move(l.end) })) };
}

export const MAX_FULL = 300; // 5 minutos

// Extiende la escena a todo el video, con una línea cada ~8 s.
export function fullScene(scene, duration) {
  const end = Math.floor(duration * 10) / 10;
  const names = [...new Set(scene.lines.map((l) => l.character))];
  return { ...scene, full: false, start: 0, end, lines: autoLines(0, end, names) };
}
