// Build "vercel" : site statique sur Vercel, API sur Render.
// /api passe par la reecriture de vercel.json ; le WebSocket va directement sur Render.
export const environment = {
  production: true,
  apiUrl: '/api',
  wsUrl: 'wss://testhakni-api.onrender.com/ws',
};
