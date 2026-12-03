import { Platform } from 'react-native';

// Enlace de invitación: https://<web>/register#invite=CODIGO
// El código va después de "#": el navegador nunca lo envía al servidor (no queda en registros de Vercel).
// Se lee una sola vez al cargar la app y se borra de la barra de direcciones y del historial.
let captured: string | null = null;

if (Platform.OS === 'web' && typeof window !== 'undefined') {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const code = params.get('invite');
  if (code) {
    captured = code.trim();
    forgetInviteInUrl();
  }
}

/** Quita el código de la barra de direcciones y del historial (el router puede volver a ponerlo al arrancar). */
export function forgetInviteInUrl() {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.location.hash.includes('invite=')) return;
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
}

/** Código traído por el enlace, si lo hay (solo web). */
export const inviteFromLink = () => captured;

/** Dirección de la web para construir enlaces (en la APK no hay window.location). */
export function webBaseUrl(): string | null {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return window.location.origin;
  return process.env.EXPO_PUBLIC_WEB_URL?.replace(/\/+$/, '') || null;
}

export const inviteUrl = (code: string) => {
  const base = webBaseUrl();
  return base ? `${base}/register#invite=${encodeURIComponent(code)}` : null;
};
