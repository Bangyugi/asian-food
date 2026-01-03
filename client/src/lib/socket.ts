import { io } from 'socket.io-client';

// Trong môi trường Dev: Kết nối tới '/' để đi qua Vite Proxy (tránh lỗi CORS)
// Trong môi trường Prod: Kết nối tới URL backend thực tế
const SOCKET_URL = import.meta.env.DEV 
  ? '/' 
  : (import.meta.env.VITE_API_URL || 'http://localhost:3001');

export const socket = io(SOCKET_URL, {
  path: '/socket.io',
  transports: ['websocket', 'polling'], // Ưu tiên WebSocket
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
});

socket.on('connect', () => {
  console.log('✅ Socket connected:', socket.id);
});

socket.on('connect_error', (err) => {
  console.error('❌ Socket connection error:', err.message);
});

socket.on('disconnect', (reason) => {
  console.warn('⚠️ Socket disconnected:', reason);
});