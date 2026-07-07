import { io, Socket } from 'socket.io-client';

const desktopServerUrl = window.codeBallisticsDesktop?.serverUrl;

const URL = desktopServerUrl
  ?? (import.meta.env.PROD && window.location.protocol !== 'file:'
  ? undefined
  : 'http://localhost:3001');

export const socket: Socket = io(URL as string, {
  autoConnect: false,
});
