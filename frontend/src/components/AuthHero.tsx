import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Icon } from './Icon';
import { colors, font, space } from '@/theme';

/** Cabecera de las pantallas de entrar y registro: logo en un círculo con degradado. */
export function AuthHero({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.hero}>
      <View style={styles.halo}>
        <View style={styles.logo}>
          <Icon name="gift-outline" size={46} color={colors.white} />
        </View>
      </View>
      <Text style={[font.display, { textAlign: 'center' }]}>{title}</Text>
      {subtitle ? <Text style={[font.body, { textAlign: 'center', color: colors.muted }]}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: space.sm, marginBottom: space.xl },
  halo: { width: 132, height: 132, borderRadius: 66, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center', marginBottom: space.md },
  logo: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
});
