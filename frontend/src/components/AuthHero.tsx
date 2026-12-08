import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, font, glow, gradient, space } from '@/theme';

/** Cabecera de las pantallas de entrar y registro: logo en un círculo con degradado. */
export function AuthHero({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.hero}>
      <View style={styles.halo}>
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.logo}>
          <Text style={{ fontSize: 44 }}>🎁</Text>
        </LinearGradient>
      </View>
      <Text style={[font.display, { textAlign: 'center' }]}>{title}</Text>
      {subtitle ? <Text style={[font.body, { textAlign: 'center', color: colors.muted }]}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: space.sm, marginBottom: space.xl },
  halo: { width: 132, height: 132, borderRadius: 66, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center', marginBottom: space.md },
  logo: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', ...glow },
});
