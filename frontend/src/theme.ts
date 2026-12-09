/**
 * Interfaz al estilo de Lizt (github.com/rodrigo2392/lizt-app, licencia MIT), con el rosa de Make A Wish:
 * - fondo blanco y texto casi negro;
 * - cabecera de color con el título en blanco;
 * - botones en píldora (rellenos o con borde);
 * - filas con imagen cuadrada a la izquierda, título en negrita y flecha;
 * - barra de pestañas blanca con la pestaña activa subrayada;
 * - todo en Montserrat.
 */
export const colors = {
  bg: '#FFFFFF',
  /** Tarjetas de contenido. */
  card: '#FFFFFF',
  /** Texto sobre tarjetas. */
  cardText: '#242424',
  cardMuted: '#646464',
  /** Bloques secundarios (avisos, paneles). */
  panel: '#F7F3F5',
  /** Fondo de los campos de texto. */
  surface: '#FFFFFF',
  /** Fondo gris claro del buscador (como el de Lizt). */
  input: '#EFEEF2',
  primary: '#E91E63',
  primaryDark: '#C2185B',
  primarySoft: '#FCE4EC',
  primaryTint: '#FCE4EC',
  /** Color de acción (botones, activo): el mismo rosa, como en Lizt. */
  accent: '#E91E63',
  /** Texto sobre el color de acción. */
  onAccent: '#FFFFFF',
  heading: '#242424',
  gold: '#C2185B',
  goldSoft: '#FCE4EC',
  text: '#242424',
  muted: '#646464',
  border: '#E7E8E9',
  danger: '#D70A26',
  dangerSoft: '#FDECEE',
  success: '#2E7D32',
  successSoft: '#E8F5E9',
  white: '#FFFFFF',
  overlay: 'rgba(0, 0, 0, 0.45)',
};

/** Bloques de color (cabecera del perfil, logo…): plano. */
export const gradient = [colors.primary, colors.primary] as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 6, md: 10, lg: 14, xl: 24, pill: 999 };

/** Familias cargadas en el layout raíz (expo-font). */
export const fonts = {
  title: 'Montserrat_700Bold',
  titleSemi: 'Montserrat_600SemiBold',
  regular: 'Montserrat_400Regular',
  medium: 'Montserrat_500Medium',
  semibold: 'Montserrat_600SemiBold',
  bold: 'Montserrat_700Bold',
};

export const font = {
  /** Título grande de pantalla. */
  display: { fontSize: 22, fontFamily: fonts.title, color: colors.heading },
  title: { fontSize: 20, fontFamily: fonts.title, color: colors.heading },
  h2: { fontSize: 16, fontFamily: fonts.bold, color: colors.heading },
  body: { fontSize: 14, fontFamily: fonts.regular, color: colors.text, lineHeight: 21 },
  small: { fontSize: 12, fontFamily: fonts.regular, color: colors.muted, lineHeight: 17 },
  label: { fontSize: 13, fontFamily: fonts.semibold, color: colors.text },
  overline: { fontSize: 11, fontFamily: fonts.semibold, color: colors.muted, letterSpacing: 0.6, textTransform: 'uppercase' as const },
};

export const shadow = {
  shadowColor: '#000000',
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 1,
};

/** Sin halo: colores planos. Se mantiene para no romper imports. */
export const glow = {};

/** Ancho máximo del contenido. En PC el menú va a la izquierda y el contenido usa más ancho. */
export const MAX_WIDTH = 1040;

/** A partir de este ancho la app usa el diseño de escritorio (menú lateral, rejilla). */
export const WIDE = 900;

/** Espacio libre al final de las pestañas (deja sitio al botón +). */
export const TAB_BAR_SPACE = 96;
