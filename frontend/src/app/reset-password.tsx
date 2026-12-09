import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/components/Text';
import { api, ApiError } from '@/lib/api';
import { forgetInviteInUrl, resetFromLink } from '@/lib/inviteLink';
import { Button, ErrorText, Field, Illustration, Page } from '@/components/ui';
import { AuthHero } from '@/components/AuthHero';
import { colors, font, radius, space } from '@/theme';

/** Se abre desde el enlace que crea el admin: /reset-password#reset=CODIGO */
export default function ResetPasswordScreen() {
  const [code, setCode] = useState(() => resetFromLink() ?? '');
  const [check, setCheck] = useState<{ valid: boolean; message: string | null; username: string | null } | null>(null);
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    forgetInviteInUrl();
    if (!code) return;
    api.auth.checkPasswordReset(code).then(setCheck, () => setCheck(null));
  }, [code]);

  const mismatch = repeat.length > 0 && password !== repeat;

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.auth.resetPassword(code.trim(), password);
      setDone(true);
    } catch (e) {
      const fields = e instanceof ApiError ? Object.values(e.fieldErrors).flat() : [];
      setError(fields[0] ?? (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Page>
        <View style={styles.center}>
          <Illustration emoji="🔒" size={96} />
          <Text style={[font.title, { textAlign: 'center' }]}>Contraseña cambiada</Text>
          <Text style={[font.body, { textAlign: 'center', color: colors.muted }]}>Ya puedes entrar con la nueva. Las sesiones que tenías abiertas se han cerrado.</Text>
          <Button title="Ir a entrar" onPress={() => router.replace('/login')} style={{ alignSelf: 'stretch' }} />
        </View>
      </Page>
    );
  }

  return (
    <Page>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <AuthHero title="Nueva contraseña" subtitle={check?.username ? `Para @${check.username}` : 'Escribe la contraseña que quieras usar a partir de ahora.'} />
          {check && !check.valid ? (
            <View style={styles.problem}>
              <Text style={{ color: colors.danger }}>⏰ {check.message}</Text>
            </View>
          ) : null}
          {!resetFromLink() ? (
            <Field label="Código del enlace" value={code} onChangeText={setCode} autoCapitalize="none" autoCorrect={false} />
          ) : null}
          <Field label="Contraseña nueva" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" hint="Mínimo 8 caracteres" />
          <Field label="Repítela" value={repeat} onChangeText={setRepeat} secureTextEntry autoComplete="new-password" textContentType="newPassword" error={mismatch ? 'No coinciden.' : undefined} onSubmitEditing={submit} />
          <ErrorText message={error} />
          <Button title="Guardar contraseña" onPress={submit} loading={busy} disabled={!code.trim() || password.length < 8 || password !== repeat || check?.valid === false} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Page>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: 460, alignSelf: 'center', padding: space.xl, gap: space.xs },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.md },
  problem: { backgroundColor: colors.dangerSoft, borderRadius: radius.md, padding: space.md, marginBottom: space.md },
});
