/**
 * Modo oscuro, inspirado en el kit "Fitness App UI Kit" de Figma:
 * - fondo casi negro y tarjetas gris oscuro;
 * - lila para los bloques grandes (cabeceras, barra de pestañas, marcos);
 * - lima solo para lo que se pulsa o está activo (botones, filtro elegido…).
 */
export const colors = {
  bg: '#232323',
  card: '#2E2E30',
  /** Fondo de campos de texto y bloques secundarios. */
  surface: '#38383B',
  primary: '#896CFE',
  primaryDark: '#6B4FE0',
  primarySoft: '#3B3458',
  primaryTint: '#302C42',
  /** Acento de acción: botones principales, filtros activos, iconos destacados. */
  accent: '#E2F163',
  /** Texto sobre el acento lima. */
  onAccent: '#232323',
  heading: '#FFFFFF',
  gold: '#E2F163',
  goldSoft: '#3D4020',
  text: '#F2F2F4',
  muted: '#A3A3AB',
  border: '#46464B',
  danger: '#FF6B6B',
  dangerSoft: '#4A2B2E',
  success: '#7CD992',
  successSoft: '#24402C',
  white: '#FFFFFF',
  overlay: 'rgba(0, 0, 0, 0.65)',
};

/** Bloques lilas (cabecera del perfil, logo…): degradado muy suave. */
export const gradient = ['#9A82FF', '#7A5CF0'] as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 10, md: 14, lg: 22, xl: 28, pill: 999 };

export const font = {
  display: { fontSize: 28, fontWeight: '800' as const, color: colors.accent, letterSpacing: -0.3 },
  title: { fontSize: 24, fontWeight: '800' as const, color: colors.heading, letterSpacing: -0.2 },
  h2: { fontSize: 18, fontWeight: '700' as const, color: colors.heading },
  body: { fontSize: 15, color: colors.text, lineHeight: 22 },
  small: { fontSize: 13, color: colors.muted, lineHeight: 18 },
  label: { fontSize: 13, fontWeight: '600' as const, color: colors.text },
  overline: { fontSize: 12, fontWeight: '700' as const, color: colors.muted, letterSpacing: 0.6, textTransform: 'uppercase' as const },
};

export const shadow = {
  shadowColor: '#000000',
  shadowOpacity: 0.25,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

/** Halo suave bajo los botones principales. */
export const glow = {
  shadowColor: '#E2F163',
  shadowOpacity: 0.18,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 5,
};

/** Ancho máximo del contenido en web/PC: la app está pensada para móvil. */
export const MAX_WIDTH = 640;

/** Espacio libre al final de las pestañas (la barra va fija abajo; deja sitio al botón +). */
export const TAB_BAR_SPACE = 96;
