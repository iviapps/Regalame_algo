/**
 * Estética copiada del kit "Fitness App UI Kit" de Figma (modo oscuro), con la paleta de Make A Wish:
 * - fondo casi negro;
 * - rosa fuerte para los bloques grandes (cabeceras, barra de pestañas, iconos de menú, avisos);
 * - rosa suave solo para lo que se pulsa o está activo (botones, filtro elegido, precios);
 * - tarjetas blancas con texto oscuro y foto a la derecha;
 * - títulos en League Spartan y texto en Poppins.
 */
export const colors = {
  bg: '#232323',
  /** Tarjetas de contenido (blancas, como en el kit). */
  card: '#FFFFFF',
  /** Texto sobre tarjetas blancas. */
  cardText: '#232323',
  cardMuted: '#6E6E73',
  /** Bloques oscuros secundarios (filas, paneles). */
  panel: '#2E2E30',
  /** Fondo de los campos de texto. */
  surface: '#FFFFFF',
  primary: '#E91E63',
  primaryDark: '#C2185B',
  primarySoft: '#4A2234',
  primaryTint: '#33252B',
  /** Acento de acción: rosa suave. */
  accent: '#F8BBD0',
  /** Texto sobre el acento. */
  onAccent: '#232323',
  heading: '#FFFFFF',
  gold: '#F8BBD0',
  goldSoft: '#4A2234',
  text: '#FFFFFF',
  muted: '#B3B3B8',
  border: '#48484C',
  danger: '#FF6B6B',
  dangerSoft: '#4A2B2E',
  success: '#7CD992',
  successSoft: '#24402C',
  white: '#FFFFFF',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

/** Bloques de color (cabecera del perfil, logo…): plano, como en el kit. */
export const gradient = [colors.primary, colors.primary] as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 };

/** Familias cargadas en el layout raíz (expo-font). */
export const fonts = {
  title: 'LeagueSpartan_700Bold',
  titleSemi: 'LeagueSpartan_600SemiBold',
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
};

export const font = {
  /** Título de pantalla: "‹ Favoritos" en rosa fuerte. */
  display: { fontSize: 22, fontFamily: fonts.title, color: colors.primary },
  title: { fontSize: 22, fontFamily: fonts.title, color: colors.heading },
  /** Títulos de sección: rosa suave. */
  h2: { fontSize: 17, fontFamily: fonts.titleSemi, color: colors.accent },
  body: { fontSize: 14, fontFamily: fonts.regular, color: colors.text, lineHeight: 21 },
  small: { fontSize: 12, fontFamily: fonts.regular, color: colors.muted, lineHeight: 17 },
  label: { fontSize: 13, fontFamily: fonts.medium, color: colors.text },
  overline: { fontSize: 11, fontFamily: fonts.semibold, color: colors.muted, letterSpacing: 0.6, textTransform: 'uppercase' as const },
};

export const shadow = {
  shadowColor: '#000000',
  shadowOpacity: 0.25,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
};

/** Sin halo: el kit usa colores planos. Se mantiene para no romper imports. */
export const glow = {};

/** Ancho máximo del contenido en web/PC: la app está pensada para móvil. */
export const MAX_WIDTH = 640;

/** Espacio libre al final de las pestañas (deja sitio al botón +). */
export const TAB_BAR_SPACE = 96;
