import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Link } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { forgetInviteInUrl, inviteCodeFromInput, inviteFromLink } from '@/lib/inviteLink';
import { useAuth } from '@/lib/auth';
import { api, ApiError } from '@/lib/api';
import { Button, ErrorText, Field, Page } from '@/components/ui';
import { AuthHero } from '@/components/AuthHero';
import { colors, space } from '@/theme';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  // Si llegó con un enlace de invitación, el código ya viene puesto y no hace falta enseñarlo.
  const fromLink = inviteFromLink();
  useEffect(forgetInviteInUrl, []);
  // Avisamos nada más abrir el enlace si ya no vale (caducado, usado o anulado).
  const check = useQuery({
    queryKey: ['invitation-check', fromLink],
    queryFn: () => api.auth.checkInvitation(fromLink!),
    enabled: !!fromLink,
    retry: false,
  });
  const linkProblem = check.data && !check.data.valid ? check.data.message : null;
  const [form, setForm] = useState({ displayName: '', username: '', email: '', password: '', inviteCode: fromLink ?? '' });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setBusy(true);
    setError(null);
    setErrors({});
    try {
      await signUp({ ...form, inviteCode: inviteCodeFromInput(form.inviteCode) });
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fieldErrors).length) setErrors(e.fieldErrors);
      else setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <AuthHero title="Crea tu cuenta" subtitle="Guarda lo que te gustaría y compártelo con quien quieras." />
          <ErrorText message={error} />
          {linkProblem ? (
            <View style={styles.expired}>
              <Text style={styles.expiredText}>⏰ {linkProblem}</Text>
            </View>
          ) : null}
          {fromLink && !errors.inviteCode && !linkProblem ? (
            <Text style={styles.invited}>💌 Te han invitado. Crea tu cuenta para entrar.</Text>
          ) : (
            <Field label="Código de invitación" value={form.inviteCode} onChangeText={set('inviteCode')} error={errors.inviteCode?.[0]} autoCapitalize="none" autoCorrect={false} hint="Make A Wish es solo por invitación: pega aquí el enlace o el código que te enviaron." />
          )}
          <Field label="Tu nombre" value={form.displayName} onChangeText={set('displayName')} error={errors.displayName?.[0]} autoComplete="name" />
          <Field label="Usuario" value={form.username} onChangeText={set('username')} error={errors.username?.[0]} autoCapitalize="none" hint="Así te encontrarán tus amigos: @usuario" />
          <Field label="Email" value={form.email} onChangeText={set('email')} error={errors.email?.[0]} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
          <Field label="Contraseña" value={form.password} onChangeText={set('password')} error={errors.password?.[0]} secureTextEntry autoComplete="new-password" hint="Mínimo 8 caracteres" />
          <Button title="Crear cuenta" onPress={submit} loading={busy} testID="register-submit" />
          <Text style={styles.footer}>
            ¿Ya tienes cuenta?{' '}
            <Link href="/login" style={styles.link}>
              Entra
            </Link>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Page>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: 460, alignSelf: 'center', padding: space.xl },
  expired: { backgroundColor: colors.dangerSoft, borderRadius: 12, padding: space.md, marginBottom: space.lg },
  expiredText: { color: colors.danger, fontWeight: '700' },
  invited: { color: colors.primary, fontWeight: '700', marginBottom: space.lg },
  footer: { textAlign: 'center', marginTop: space.xl, color: colors.muted },
  link: { color: colors.primary, fontWeight: '700' },
});
