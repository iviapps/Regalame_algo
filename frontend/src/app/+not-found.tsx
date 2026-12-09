import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { router, Stack } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, Page } from '@/components/ui';
import { colors, font, gradient, space } from '@/theme';

export default function NotFoundScreen() {
  return (
    <Page>
      <Stack.Screen options={{ title: '' }} />
      <View style={styles.container}>
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.badge}>
          <Text style={styles.code}>404</Text>
        </LinearGradient>
        <Text style={[font.title, styles.center]}>Ups… algo salió mal</Text>
        <Text style={[font.body, styles.center, { color: colors.muted }]}>Esta página no existe o ya no está disponible.</Text>
        <Button title="Volver al inicio" onPress={() => router.replace('/')} style={{ alignSelf: 'stretch', marginTop: space.lg }} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.md },
  badge: { paddingHorizontal: space.xl, paddingVertical: space.md, borderRadius: 28, marginBottom: space.md },
  code: { fontSize: 64, fontWeight: '900', color: colors.primary, letterSpacing: 2 },
  center: { textAlign: 'center' },
});
