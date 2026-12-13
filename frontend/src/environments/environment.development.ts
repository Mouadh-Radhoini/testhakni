export const environment = {
  production: false,
  // Relatif : ng serve redirige /api vers le backend via proxy.conf.js (pas de souci de CORS)
  apiUrl: '/api',
  // Vide : meme hote que la page (proxy de ng serve)
  wsUrl: '',
};
