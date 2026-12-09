import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Button, ErrorText, Illustration, Page } from '@/components/ui';
import { colors, font, space } from '@/theme';

/**
 * Bienvenida de la primera vez. Pregunta si ya conoce la app:
 *  - Sí → directo a la app, sin recorrido.
 *  - No → la app se abre con indicaciones sobre la propia interfaz (CoachMarks).
 */
export default function WelcomeScreen() {
  const { user, updateUser } = useAuth();
  const [busy, setBusy] = useState<'known' | 'show' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const finish = async (knowsApp: boolean) => {
    setBusy(knowsApp ? 'known' : 'show');
    setError(null);
    try {
      updateUser(await api.me.update({ onboardingCompleted: true, tourCompleted: knowsApp }));
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  };

  return (
    <Page>
      <SafeAreaView style={styles.container}>
        <View style={styles.top}>
          <Illustration emoji="👋" size={128} />
          <Text style={[font.display, styles.center]}>¡Hola, {user?.displayName.split(' ')[0]}!</Text>
          <Text style={[font.body, styles.center, { color: colors.muted }]}>
            Guarda lo que te gustaría, organízalo en listas y decide quién puede verlas. Tus amigos eligen qué regalarte sin que tú lo sepas.
          </Text>
        </View>
        <ErrorText message={error} />
        <View style={styles.actions}>
          <Text style={[font.h2, styles.center]}>¿Ya conoces Make A Wish?</Text>
          <Button title="No, enséñame" onPress={() => finish(false)} loading={busy === 'show'} disabled={busy !== null} testID="welcome-no" />
          <Button
            title="Sí, ya la conozco"
            variant="secondary"
            onPress={() => finish(true)}
            loading={busy === 'known'}
            disabled={busy !== null}
            testID="welcome-yes"
          />
        </View>
      </SafeAreaView>
    </Page>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between', width: '100%', maxWidth: 560, alignSelf: 'center', padding: space.xl },
  top: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg },
  center: { textAlign: 'center' },
  actions: { gap: space.md, paddingBottom: space.lg },
});
