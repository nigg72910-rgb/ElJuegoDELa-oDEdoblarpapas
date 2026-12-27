import { useEffect, useState } from 'react';
import { autoLines } from '../lib/scene.js';

export default function ScriptEditor({ scene, onSave, onClose }) {
  const [draft, setDraft] = useState(scene);
  const [msg, setMsg] = useState('');
  useEffect(() => setDraft(scene), [scene.videoId, scene.start, scene.end]);

  const line = (i, key, value) => setDraft({ ...draft, lines: draft.lines.map((l, j) => (j === i ? { ...l, [key]: value } : l)) });
  const num = (v) => (v === '' ? '' : Number(v));

  function save() {
    const d = { ...draft, start: Number(draft.start), end: Number(draft.end) };
    const len = d.end - d.start;
    if (!(len > 0 && len <= 300)) return setMsg('El recorte debe durar máximo 5 minutos.');
    const bad = d.lines.findIndex((l) => !(l.start !== '' && l.end !== '' && l.start >= d.start && l.end <= d.end && l.end > l.start));
    if (bad >= 0) return setMsg(`Revisa los tiempos de la línea ${bad + 1}: deben quedar dentro del recorte y el fin después del inicio.`);
    if (!d.lines.length) return setMsg('Agrega al menos una línea.');
    onSave({ ...d, lines: [...d.lines].sort((a, b) => a.start - b.start) });
    onClose();
  }

  const names = [...new Set(draft.lines.map((l) => l.character))];
  return (
    <div className="card entrar space-y-3">
      <h3 className="titulo text-lg">Editor de guion</h3>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">Inicio del recorte (s)<input className="input" type="number" step="0.5" value={draft.start} onChange={(e) => setDraft({ ...draft, start: num(e.target.value) })} /></label>
        <label className="text-sm">Fin del recorte (s)<input className="input" type="number" step="0.5" value={draft.end} onChange={(e) => setDraft({ ...draft, end: num(e.target.value) })} /></label>
        <button className="btn-ghost text-sm" onClick={() => setDraft({ ...draft, lines: autoLines(Number(draft.start), Number(draft.end), names.length ? names : undefined) })}>Repartir líneas</button>
      </div>
      {draft.lines.map((l, i) => (
        <div key={l.id} className="grid grid-cols-[1fr_1fr_2fr_auto] gap-2 text-sm">
          <input aria-label="Inicio" className="input" type="number" step="0.1" value={l.start} onChange={(e) => line(i, 'start', num(e.target.value))} />
          <input aria-label="Fin" className="input" type="number" step="0.1" value={l.end} onChange={(e) => line(i, 'end', num(e.target.value))} />
          <input aria-label="Personaje" className="input" value={l.character} onChange={(e) => line(i, 'character', e.target.value)} />
          <button aria-label="Borrar línea" onClick={() => setDraft({ ...draft, lines: draft.lines.filter((_, j) => j !== i) })}>🗑️</button>
          <input aria-label="Texto" className="input col-span-4" value={l.text} onChange={(e) => line(i, 'text', e.target.value)} />
        </div>
      ))}
      {msg && <p className="text-sol">{msg}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="btn-cian" onClick={save}>Guardar guion</button>
        <button className="btn-ghost" onClick={() => {
          const last = draft.lines.at(-1);
          const s = Math.min(last ? Number(last.end) + 0.3 : Number(draft.start), Number(draft.end) - 3);
          setDraft({ ...draft, lines: [...draft.lines, { id: `n${Date.now()}`, start: Math.round(s * 10) / 10, end: Math.round((s + 3) * 10) / 10, character: names[0] || 'Voz 1', text: '' }] });
        }}>+ Línea</button>
        <button className="btn-ghost" onClick={() => navigator.clipboard?.writeText(JSON.stringify(draft, null, 2)).then(() => setMsg('JSON copiado: pégalo en src/data/scenes.json'))}>Copiar JSON</button>
        <button className="btn-ghost" onClick={onClose}>Cerrar</button>
      </div>
    </div>
  );
}
