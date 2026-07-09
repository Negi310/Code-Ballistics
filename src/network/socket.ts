import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from './api';

const desktopServerUrl = window.codeBallisticsDesktop?.serverUrl;

const URL = desktopServerUrl
  ?? (API_BASE_URL || undefined);

export const socket: Socket = io(URL as string, {
  autoConnect: false,
  withCredentials: true,
});
