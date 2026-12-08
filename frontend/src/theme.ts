export const colors = {
  bg: '#F6F2F4',
  card: '#FFFFFF',
  /** Fondo de campos de texto y bloques secundarios. */
  surface: '#FBF7F9',
  primary: '#C2185B',
  primaryDark: '#8E0F42',
  primarySoft: '#FCE4EC',
  primaryTint: '#FFF1F6',
  /** Títulos: granate muy oscuro, como el morado oscuro del diseño de referencia. */
  heading: '#4A0E2B',
  gold: '#C98A00',
  goldSoft: '#FFF4D6',
  text: '#2B1B1F',
  muted: '#8C7B81',
  border: '#EEE2E7',
  danger: '#C62828',
  dangerSoft: '#FDECEC',
  success: '#2E7D32',
  successSoft: '#E7F5EA',
  white: '#FFFFFF',
  overlay: 'rgba(43, 14, 28, 0.45)',
};

/** Degradado de los botones principales y elementos destacados. */
export const gradient = ['#D81B60', '#8E0F42'] as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 10, md: 14, lg: 22, xl: 28, pill: 999 };

export const font = {
  display: { fontSize: 28, fontWeight: '800' as const, color: colors.heading, letterSpacing: -0.3 },
  title: { fontSize: 24, fontWeight: '800' as const, color: colors.heading, letterSpacing: -0.2 },
  h2: { fontSize: 18, fontWeight: '700' as const, color: colors.heading },
  body: { fontSize: 15, color: colors.text, lineHeight: 22 },
  small: { fontSize: 13, color: colors.muted, lineHeight: 18 },
  label: { fontSize: 13, fontWeight: '600' as const, color: colors.text },
  overline: { fontSize: 12, fontWeight: '700' as const, color: colors.muted, letterSpacing: 0.6, textTransform: 'uppercase' as const },
};

export const shadow = {
  shadowColor: '#6B2B3A',
  shadowOpacity: 0.07,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

/** Sombra rosada bajo los botones principales. */
export const glow = {
  shadowColor: '#C2185B',
  shadowOpacity: 0.28,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 5,
};

/** Ancho máximo del contenido en web/PC: la app está pensada para móvil. */
export const MAX_WIDTH = 640;

/** Espacio inferior para que la barra de pestañas flotante no tape el contenido. */
export const TAB_BAR_SPACE = 110;
