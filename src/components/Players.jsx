export default function Players({ state, badge, speaking }) {
  return (
    <ul className="flex flex-wrap gap-3">
      {state.players.map((p) => (
        <li key={p.id} className={`card flex items-center gap-2 !p-3 transition ${speaking === p.id ? 'brillo' : ''} ${p.connected ? '' : 'opacity-40'}`}>
          <span className={`text-3xl ${speaking === p.id ? 'latido' : ''}`}>{p.avatar}</span>
          <div>
            <div className="font-bold">{p.name} {state.hostId === p.id && '👑'}</div>
            <div className="text-xs text-cian">{p.connected ? badge?.(p) : 'desconectado'}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}
