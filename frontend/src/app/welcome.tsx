import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Button, ErrorText, Page } from '@/components/ui';
import { font, space } from '@/theme';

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
        <Text style={styles.emoji}>👋</Text>
        <Text style={[font.title, styles.center]}>¡Hola, {user?.displayName}!</Text>
        <Text style={[font.h2, styles.center]}>¿Ya conoces Make A Wish?</Text>
        <ErrorText message={error} />
        <View style={styles.actions}>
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
  container: { flex: 1, justifyContent: 'center', padding: space.xl, gap: space.lg },
  center: { textAlign: 'center' },
  emoji: { fontSize: 72, textAlign: 'center' },
  actions: { gap: space.md, marginTop: space.lg },
});
