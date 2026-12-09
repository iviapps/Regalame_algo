import { Platform } from 'react-native';

// Enlace de invitación: https://<web>/register#invite=CODIGO
// El código va después de "#": el navegador nunca lo envía al servidor (no queda en registros de Vercel).
// Se lee una sola vez al cargar la app y se borra de la barra de direcciones y del historial.
// Igual con el enlace para cambiar la contraseña: https://<web>/reset-password#reset=CODIGO
let captured: string | null = null;
let capturedReset: string | null = null;

if (Platform.OS === 'web' && typeof window !== 'undefined') {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  captured = params.get('invite')?.trim() || null;
  capturedReset = params.get('reset')?.trim() || null;
  forgetInviteInUrl();
}

/** Quita el código de la barra de direcciones y del historial (el router puede volver a ponerlo al arrancar). */
export function forgetInviteInUrl() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  const hash = window.location.hash;
  if (!hash.includes('invite=') && !hash.includes('reset=')) return;
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
}

/** Código del enlace de "nueva contraseña", si lo hay (solo web). */
export const resetFromLink = () => capturedReset;

/** Código traído por el enlace, si lo hay (solo web). */
export const inviteFromLink = () => captured;

/** Acepta el código solo o el enlace entero pegado (…#invite=CODIGO) y devuelve solo el código. */
export function inviteCodeFromInput(text: string): string {
  const t = text.trim();
  const m = t.match(/[#?&]invite=([^&#\s]+)/);
  if (!m) return t;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return m[1];
  }
}

/** Dirección de la web para construir enlaces (en la APK no hay window.location). */
export function webBaseUrl(): string | null {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return window.location.origin;
  return process.env.EXPO_PUBLIC_WEB_URL?.replace(/\/+$/, '') || null;
}

export const resetUrl = (code: string) => {
  const base = webBaseUrl();
  return base ? `${base}/reset-password#reset=${encodeURIComponent(code)}` : null;
};

export const inviteUrl = (code: string) => {
  const base = webBaseUrl();
  return base ? `${base}/register#invite=${encodeURIComponent(code)}` : null;
};
