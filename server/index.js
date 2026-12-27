import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { fileURLToPath } from 'url';
import path from 'path';

const app = express();
const http = createServer(app);
const io = new Server(http, { maxHttpBufferSize: 4e6 });
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../dist');
app.use(express.static(dist));

const rooms = new Map();
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const newCode = () => {
  let c;
  do c = Array.from({ length: 4 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
  while (rooms.has(c));
  return c;
};

const connected = (r) => r.players.filter((p) => p.connected);
const publicState = (r) => ({
  code: r.code, hostId: r.hostId, solo: r.solo, phase: r.phase, players: r.players,
  scene: r.scene, assignments: r.assignments, ready: r.ready, votes: r.votes, round: r.round,
});
const emit = (r) => io.to(r.code).emit('state', publicState(r));

function resetRound(r) {
  r.takes = {}; r.ready = {}; r.votes = {}; r.loaded = new Set(); r.watched = new Set(); r.round += 1;
  io.to(r.code).emit('clearTakes');
}

const hasLines = (r, pid) => Object.values(r.assignments).includes(pid);

// Avanza de fase cuando ya no falta nadie (también tras una desconexión).
function advance(r) {
  const people = connected(r);
  if (!people.length) return;
  // Se espera también a quien se desconectó un momento (se le saca tras 60 s).
  if (r.phase === 'recording' && r.players.every((p) => r.ready[p.id] || !hasLines(r, p.id))) {
    r.phase = 'premiere'; r.loaded = new Set(); r.watched = new Set();
  } else if (r.phase === 'premiere') {
    if (!r.started && people.every((p) => r.loaded.has(p.id))) go(r);
    if (people.every((p) => r.watched.has(p.id))) r.phase = 'results';
  }
}

function go(r) {
  clearTimeout(r.goTimer);
  r.started = true;
  io.to(r.code).emit('go');
}

const validScene = (s) =>
  s && typeof s.videoId === 'string' && /^[\w-]{11}$/.test(s.videoId) &&
  Number.isFinite(s.start) && Number.isFinite(s.end) && s.start >= 0 && s.end > s.start && s.end - s.start <= 300.5 &&
  Array.isArray(s.lines) && s.lines.length > 0 && s.lines.length <= 60 &&
  s.lines.every((l) => typeof l.id === 'string' && Number.isFinite(l.start) && Number.isFinite(l.end) &&
    l.start >= s.start - 0.05 && l.end <= s.end + 0.05 && l.end > l.start &&
    typeof l.text === 'string' && typeof l.character === 'string');

io.on('connection', (socket) => {
  let room = null;
  let pid = null;

  const enter = (r, player, ack) => {
    room = r; pid = player.id; player.connected = true; player.socket = socket.id;
    clearTimeout(r.timers[pid]);
    socket.join(r.code);
    ack({ ok: true, playerId: pid, state: publicState(r) });
    for (const [lineId, t] of Object.entries(r.takes)) socket.emit('take', { lineId, ...t });
    emit(r);
  };

  socket.on('join', ({ code, name, avatar, playerId, create, solo } = {}, ack = () => {}) => {
    if (typeof playerId !== 'string' || !playerId) return ack({ error: 'Sesión inválida' });
    let r;
    if (create) {
      r = { code: newCode(), hostId: playerId, solo: !!solo, phase: 'lobby', players: [], scene: null,
        assignments: {}, takes: {}, ready: {}, votes: {}, loaded: new Set(), watched: new Set(), round: 0, timers: {} };
      rooms.set(r.code, r);
    } else {
      r = rooms.get(String(code || '').toUpperCase());
      if (!r) return ack({ error: 'No existe una sala con ese código' });
    }
    let player = r.players.find((p) => p.id === playerId);
    if (!player) {
      if (r.solo && !create) return ack({ error: 'Esa sala es de prueba individual' });
      if (r.players.length >= 8) return ack({ error: 'La sala está llena' });
      player = { id: playerId, name: String(name || 'Anónimo').slice(0, 16), avatar: String(avatar || '🎤').slice(0, 4), score: 0 };
      r.players.push(player);
    }
    enter(r, player, ack);
  });

  // Todos los eventos de juego requieren estar dentro de una sala.
  const on = (event, fn) => socket.on(event, (data, ack) => {
    if (!room) return;
    fn(data ?? {}, room, room.hostId === pid, typeof ack === 'function' ? ack : () => {});
    advance(room);
    emit(room);
  });

  on('scene', (scene, r) => {
    if (!['lobby', 'roles'].includes(r.phase) || !validScene(scene)) return;
    if (r.phase === 'lobby' && r.hostId !== pid) return;
    r.scene = scene;
    const ids = new Set(scene.lines.map((l) => l.id));
    r.assignments = Object.fromEntries(Object.entries(r.assignments).filter(([id]) => ids.has(id)));
  });
  on('toRoles', (_, r, host) => {
    if (!host || !r.scene) return;
    resetRound(r); r.assignments = {}; r.phase = 'roles';
    if (r.solo) r.scene.lines.forEach((l) => (r.assignments[l.id] = pid));
  });
  on('claim', ({ lineIds }, r) => {
    if (r.phase !== 'roles' || !Array.isArray(lineIds)) return;
    const ids = lineIds.filter((id) => r.scene.lines.some((l) => l.id === id));
    const mine = ids.every((id) => r.assignments[id] === pid);
    for (const id of ids) {
      if (mine) delete r.assignments[id];
      else if (!r.assignments[id]) r.assignments[id] = pid;
    }
  });
  on('split', (_, r, host) => {
    if (!host || r.phase !== 'roles') return;
    const people = connected(r);
    r.assignments = Object.fromEntries(r.scene.lines.map((l, i) => [l.id, people[i % people.length].id]));
  });
  on('toRecording', (_, r, host) => {
    if (!host || r.phase !== 'roles' || !Object.keys(r.assignments).length) return;
    r.phase = 'recording'; r.started = false;
  });
  on('take', ({ lineId, audio, mime }, r, _, ack) => {
    if (r.phase !== 'recording' || r.assignments[lineId] !== pid || !Buffer.isBuffer(audio)) return;
    r.takes[lineId] = { audio, mime: String(mime), playerId: pid };
    socket.to(r.code).emit('take', { lineId, ...r.takes[lineId] });
    if (Object.entries(r.assignments).every(([id, owner]) => owner !== pid || r.takes[id])) r.ready[pid] = true;
    ack({ ok: true });
  });
  on('forcePremiere', (_, r, host) => {
    if (host && r.phase === 'recording') { r.phase = 'premiere'; r.loaded = new Set(); r.watched = new Set(); }
  });
  on('loaded', (_, r) => {
    if (r.phase !== 'premiere') return;
    r.loaded.add(pid);
    if (r.started) socket.emit('go');
    else { clearTimeout(r.goTimer); r.goTimer = setTimeout(() => go(r), 20000); }
  });
  on('watched', (_, r) => { if (r.phase === 'premiere') r.watched.add(pid); });
  on('skip', (_, r, host) => { if (host && r.phase === 'premiere') r.phase = 'results'; });
  on('vote', ({ target }, r) => {
    if (r.phase !== 'results' || r.votes[pid] || !r.players.some((p) => p.id === target)) return;
    if (target === pid && connected(r).length > 1) return;
    r.votes[pid] = target;
    r.players.find((p) => p.id === target).score += 1;
  });
  on('replay', (_, r, host) => {
    if (host && r.phase === 'results') { r.phase = 'premiere'; r.started = false; r.loaded = new Set(); r.watched = new Set(); }
  });
  on('toLobby', (_, r, host) => { if (host) { resetRound(r); r.assignments = {}; r.phase = 'lobby'; } });

  socket.on('disconnect', () => {
    const r = room;
    const p = r?.players.find((x) => x.id === pid);
    if (!p || p.socket !== socket.id) return;
    p.connected = false;
    advance(r); emit(r);
    r.timers[p.id] = setTimeout(() => {
      r.players = r.players.filter((x) => x !== p);
      if (!r.players.length) return rooms.delete(r.code);
      if (r.hostId === p.id) r.hostId = (connected(r)[0] || r.players[0]).id;
      if (r.phase === 'roles') r.assignments = Object.fromEntries(Object.entries(r.assignments).filter(([, id]) => id !== p.id));
      advance(r); emit(r);
    }, 60000);
  });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => console.log(`🎙️  Doblaje Neón listo en http://localhost:${PORT}`));
