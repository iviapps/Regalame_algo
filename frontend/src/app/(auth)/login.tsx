import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Text } from '@/components/Text';
import { Link } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { Button, ErrorText, Field, Page } from '@/components/ui';
import { AuthHero } from '@/components/AuthHero';
import { colors, space } from '@/theme';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await signIn(login, password);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <AuthHero title="Make A Wish" subtitle="Tus deseos, en un solo sitio, para quien tú quieras." />
          <ErrorText message={error} />
          <Field label="Email o usuario" value={login} onChangeText={setLogin} autoCapitalize="none" autoComplete="username" textContentType="username" />
          <Field label="Contraseña" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" onSubmitEditing={submit} />
          <Button title="Entrar" onPress={submit} loading={busy} disabled={!login || !password} testID="login-submit" />
          <Text style={styles.forgot}>¿Has olvidado la contraseña? Pídele al admin un enlace para poner una nueva.</Text>
          <Text style={styles.footer}>
            ¿No tienes cuenta?{' '}
            <Link href="/register" style={styles.link}>
              Regístrate
            </Link>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Page>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: 460, alignSelf: 'center', padding: space.xl, gap: space.xs },
  forgot: { textAlign: 'center', marginTop: space.md, fontSize: 12, color: colors.muted },
  footer: { textAlign: 'center', marginTop: space.xl, color: colors.muted },
  link: { color: colors.primary, fontWeight: '700' },
});
