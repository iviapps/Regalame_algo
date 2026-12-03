import { useState } from 'react';
import { Platform, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { confirm } from '@/lib/confirm';
import { inviteUrl } from '@/lib/inviteLink';
import type { Invitation } from '@/lib/types';
import { Button, Empty, ErrorText, Field, Loading, Page } from '@/components/ui';
import { colors, font, radius, space } from '@/theme';

const STATUS: Record<Invitation['status'], string> = {
  pending: 'Pendiente',
  used: 'Usada',
  expired: 'Caducada',
  revoked: 'Anulada',
};

const date = (iso: string) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

export default function InvitationsScreen() {
  const queryClient = useQueryClient();
  const invitations = useQuery({ queryKey: ['invitations'], queryFn: api.invitations.list });
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // El enlace solo existe ahora: el servidor no guarda el código, así que no se puede volver a ver.
  const [created, setCreated] = useState<{ link: string; note: string | null } | null>(null);
  const [copied, setCopied] = useState(false);

  if (invitations.isPending) return <Loading />;

  const create = async () => {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const res = await api.invitations.create(note.trim() || null);
      const link = inviteUrl(res.code) ?? res.code;
      setCreated({ link, note: res.invitation.note });
      setNote('');
      await queryClient.invalidateQueries({ queryKey: ['invitations'] });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    if (!created) return;
    const message = `Te invito a Make A Wish 🎁 Crea tu cuenta con este enlace (sirve una sola vez): ${created.link}`;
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

  const revoke = async (inv: Invitation) => {
    if (!(await confirm('¿Anular la invitación?', 'El enlace dejará de funcionar.', 'Anular'))) return;
    setError(null);
    try {
      await api.invitations.revoke(inv.id);
      await queryClient.invalidateQueries({ queryKey: ['invitations'] });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Page>
      <ScrollView contentContainerStyle={{ padding: space.xl, gap: space.lg }}>
        <Text style={font.small}>
          Cada enlace sirve para una sola persona y caduca en 7 días. Quien lo use pasa a ser tu amigo.
        </Text>
        <Field label="¿Para quién? (opcional)" value={note} onChangeText={setNote} placeholder="Ej: Marta" maxLength={60} />
        <Button title="Crear invitación" onPress={create} loading={busy} testID="create-invitation" />
        <ErrorText message={error} />

        {created ? (
          <View style={styles.created}>
            <Text style={styles.createdTitle}>Invitación{created.note ? ` para ${created.note}` : ''} lista</Text>
            <Text selectable style={styles.link} testID="invitation-link">{created.link}</Text>
            <Text style={font.small}>Cópiala ahora: por seguridad no se guarda y no podrás volver a verla.</Text>
            <Button title={copied ? '¡Copiado!' : Platform.OS === 'web' ? 'Compartir o copiar' : 'Compartir'} onPress={share} />
          </View>
        ) : null}

        {invitations.data?.length ? (
          <View style={{ gap: space.sm }}>
            <Text style={font.h2}>Tus invitaciones</Text>
            {invitations.data.map((inv) => (
              <View key={inv.id} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{inv.note ?? 'Sin nombre'}</Text>
                  <Text style={font.small}>
                    {inv.status === 'used' && inv.usedByUsername
                      ? `Usada por @${inv.usedByUsername}`
                      : inv.status === 'pending'
                        ? `Pendiente · caduca el ${date(inv.expiresAt)}`
                        : `${STATUS[inv.status]} · creada el ${date(inv.createdAt)}`}
                  </Text>
                </View>
                {inv.status === 'pending' ? (
                  <Button title="Anular" variant="secondary" onPress={() => revoke(inv)} />
                ) : null}
              </View>
            ))}
          </View>
        ) : (
          <Empty emoji="💌" title="Aún no has invitado a nadie" />
        )}
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  created: { gap: space.sm, backgroundColor: colors.primarySoft, borderRadius: radius.lg, padding: space.lg },
  createdTitle: { fontWeight: '700', color: colors.text },
  link: { color: colors.primary, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.card, borderRadius: radius.md, padding: space.md },
  rowTitle: { fontWeight: '600', color: colors.text },
});
