export const colors = {
  bg: '#FFF8F6',
  card: '#FFFFFF',
  primary: '#C2185B',
  primaryDark: '#8E0F42',
  primarySoft: '#FCE4EC',
  gold: '#D99A00',
  text: '#2B1B1F',
  muted: '#7A6A6E',
  border: '#F0E1DE',
  danger: '#C62828',
  success: '#2E7D32',
  white: '#FFFFFF',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 8, md: 12, lg: 18, pill: 999 };

export const font = {
  title: { fontSize: 26, fontWeight: '800' as const, color: colors.text },
  h2: { fontSize: 19, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 15, color: colors.text },
  small: { fontSize: 13, color: colors.muted },
};

export const shadow = {
  shadowColor: '#6B2B3A',
  shadowOpacity: 0.08,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
};

/** Ancho máximo del contenido en web/PC: la app está pensada para móvil. */
export const MAX_WIDTH = 640;
