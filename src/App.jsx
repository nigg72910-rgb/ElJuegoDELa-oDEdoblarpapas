import { useEffect, useRef, useState } from 'react';
import { socket, playerId } from './lib/socket.js';
import { decode } from './lib/audio.js';
import Home from './screens/Home.jsx';
import Lobby from './screens/Lobby.jsx';
import Roles from './screens/Roles.jsx';
import Studio from './screens/Studio.jsx';
import Premiere from './screens/Premiere.jsx';
import Results from './screens/Results.jsx';

const SCREENS = { lobby: Lobby, roles: Roles, recording: Studio, premiere: Premiere, results: Results };

export default function App() {
  const [state, setState] = useState(null);
  const [error, setError] = useState('');
  const takes = useRef({});
  const session = useRef(null);

  const join = (data) => {
    setError('');
    socket.emit('join', { ...data, playerId }, (res) => {
      if (res.error) return setError(res.error);
      session.current = { ...data, create: false, code: res.state.code };
      setState(res.state);
    });
  };

  useEffect(() => {
    const onState = (s) => setState(s);
    const onTake = ({ lineId, audio, playerId: by }) => {
      takes.current[lineId] = { playerId: by, buffer: decode(audio).catch(() => null) };
    };
    const onClear = () => (takes.current = {});
    const onReconnect = () => session.current && socket.emit('join', { ...session.current, playerId }, (res) => {
      if (res.error) { session.current = null; setState(null); setError('La sala se cerró. Crea una nueva.'); }
    });
    socket.on('state', onState).on('take', onTake).on('clearTakes', onClear).on('connect', onReconnect);
    return () => socket.off('state', onState).off('take', onTake).off('clearTakes', onClear).off('connect', onReconnect);
  }, []);

  const Screen = state && SCREENS[state.phase];
  return (
    <main className="mx-auto max-w-5xl p-4">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="titulo text-2xl sm:text-3xl">🎙️ Doblaje <span className="text-rosa">Neón</span></h1>
        {state && !state.solo && (
          <button className="card !py-2 font-titulo" title="Copiar código" onClick={() => navigator.clipboard?.writeText(state.code)}>
            Sala <span className="text-cian tracking-widest">{state.code}</span>
          </button>
        )}
        {state?.solo && <span className="card !py-2 font-titulo text-cian">Prueba solo</span>}
      </header>
      {!Screen ? <Home join={join} error={error} /> : (
        <div key={state.phase} className="entrar">
          <Screen state={state} me={playerId} isHost={state.hostId === playerId} send={(e, d) => socket.emit(e, d)}
            sendTake={(d) => new Promise((ok) => socket.timeout(30000).emit('take', d, (err) => ok(!err)))} takes={takes} />
        </div>
      )}
    </main>
  );
}
