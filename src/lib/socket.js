import { io } from 'socket.io-client';
export const socket = io({ transports: ['websocket', 'polling'], tryAllTransports: true });
// Un id por pestaña: permite reconectarse sin perder tu lugar.
export const playerId = sessionStorage.getItem('pid') || Math.random().toString(36).slice(2) + Date.now().toString(36);
sessionStorage.setItem('pid', playerId);
