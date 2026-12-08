import { useState } from 'react';
import { Platform, ScrollView, Share, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { api } from '@/lib/api';
import { resetUrl } from '@/lib/inviteLink';
import { Button, ErrorText, Field, Page } from '@/components/ui';
import { colors, font, fonts, radius, space } from '@/theme';

const time = (iso: string) => new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

/** Solo admin: crea un enlace de un solo uso (1 hora) para que alguien ponga una contraseña nueva. */
export default function PasswordHelpScreen() {
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // El enlace solo existe ahora: el servidor guarda solo su huella.
  const [created, setCreated] = useState<{ link: string; who: string; expiresAt: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const create = async () => {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const res = await api.passwordResets.create(username.trim());
      setCreated({ link: resetUrl(res.code) ?? res.code, who: `${res.displayName} (@${res.username})`, expiresAt: res.expiresAt });
      setUsername('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    if (!created) return;
    const message = `Para poner una contraseña nueva en Make A Wish, abre este enlace antes de las ${time(created.expiresAt)} (sirve una sola vez): ${created.link}`;
    if (Platform.OS === 'web') {
      const nav = globalThis.navigator as Navigator | undefined;
      if (typeof nav?.share === 'function') {
        await nav.share({ text: message }).catch(() => {});
        return;
      }
      await nav?.clipboard?.writeText(created.link);
      setCopied(true);
      return;
    }
    await Share.share({ message });
  };

  return (
    <Page>
      <ScrollView contentContainerStyle={{ padding: space.xl, gap: space.lg }} keyboardShouldPersistTaps="handled">
        <Text style={font.small}>
          Si alguien ha olvidado su contraseña, crea aquí un enlace y pásaselo (WhatsApp, en persona…). Caduca en 1 hora, sirve una sola vez y
          cierra sus sesiones abiertas. Crear uno nuevo anula el anterior.
        </Text>
        <Field label="Usuario" value={username} onChangeText={setUsername} placeholder="@usuario" autoCapitalize="none" autoCorrect={false} onSubmitEditing={create} />
        <Button title="Crear enlace" onPress={create} loading={busy} disabled={!username.trim()} />
        <ErrorText message={error} />

        {created ? (
          <View style={styles.created}>
            <Text style={styles.createdTitle}>Enlace para {created.who}</Text>
            <Text selectable style={styles.link}>{created.link}</Text>
            <Text style={styles.note}>Caduca a las {time(created.expiresAt)}. Cópialo ahora: por seguridad no se guarda y no podrás volver a verlo.</Text>
            <Button title={copied ? '¡Copiado!' : Platform.OS === 'web' ? 'Compartir o copiar' : 'Compartir'} onPress={share} />
          </View>
        ) : null}
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  created: { gap: space.sm, backgroundColor: colors.primary, borderRadius: radius.lg, padding: space.lg },
  createdTitle: { fontFamily: fonts.title, fontSize: 17, color: colors.white },
  link: { color: colors.white, fontFamily: fonts.medium, fontSize: 13 },
  note: { fontSize: 12, color: colors.white },
});
