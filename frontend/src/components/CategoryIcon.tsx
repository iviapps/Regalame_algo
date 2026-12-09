import { StyleSheet, View, type ViewStyle } from 'react-native';
import { categoryOf } from '@/lib/categories';
import { colors } from '@/theme';
import { Icon } from './Icon';

/**
 * Icono de la categoría con la misma estética que el icono de la app: dibujo blanco sobre un
 * cuadrado rosa. Sustituye a la foto cuando el deseo no tiene ninguna.
 */
export function CategoryIcon({ category, size = 104, rounded = true, style }: { category: string | null | undefined; size?: number; rounded?: boolean; style?: ViewStyle }) {
  const c = categoryOf(category);
  return (
    <View
      accessibilityLabel={c.label}
      style={[styles.box, { width: size, height: size, borderRadius: rounded ? size * 0.22 : 0 }, style]}
    >
      <Icon name={c.icon} size={size * 0.5} color={colors.white} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
