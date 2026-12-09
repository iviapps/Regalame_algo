import { StyleSheet, Text as RNText, type TextProps } from 'react-native';
import { colors, fonts } from '@/theme';

/** Montserrat según el grosor pedido (con fuentes propias, fontWeight no cambia de archivo en Android). */
const BY_WEIGHT: Record<string, string> = {
  '100': fonts.regular,
  '200': fonts.regular,
  '300': fonts.regular,
  '400': fonts.regular,
  normal: fonts.regular,
  '500': fonts.medium,
  '600': fonts.semibold,
  '700': fonts.bold,
  bold: fonts.bold,
  '800': fonts.bold,
  '900': fonts.bold,
};

/** Text de React Native con Montserrat por defecto: toda la app usa la misma tipografía. */
export function Text({ style, ...props }: TextProps) {
  const flat = StyleSheet.flatten(style) ?? {};
  const family = flat.fontFamily ?? BY_WEIGHT[String(flat.fontWeight ?? '400')] ?? fonts.regular;
  return <RNText {...props} style={[{ color: colors.text }, style, { fontFamily: family, fontWeight: undefined }]} />;
}
