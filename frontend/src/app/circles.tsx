import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button, Empty, ErrorText, Field, Loading, Page } from '@/components/ui';
import { colors, font, radius, space } from '@/theme';

export default function CirclesScreen() {
  const queryClient = useQueryClient();
  const circles = useQuery({ queryKey: ['circles'], queryFn: api.circles.mine });
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: () => api.circles.create(name.trim()),
    onSuccess: async () => {
      setName('');
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['circles'] });
    },
    onError: (e) => setError((e as Error).message),
  });

  if (circles.isPending) return <Loading />;
  const list = circles.data ?? [];

  return (
    <Page>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={font.small}>
          Los círculos agrupan a tus amigos («Familia», «Trabajo»…) para dar acceso a una lista de golpe.
        </Text>
        <ErrorText message={error ?? circles.error?.message} />

        <View style={styles.newRow}>
          <View style={{ flex: 1 }}>
            <Field label="Nuevo círculo" value={name} onChangeText={setName} placeholder="Ej: Familia" maxLength={40} />
          </View>
          <Button title="Crear" onPress={() => create.mutate()} loading={create.isPending} disabled={!name.trim()} style={styles.createBtn} />
        </View>

        {list.length === 0 ? (
          <Empty emoji="⭕" title="Sin círculos" text="Crea uno y añade a tus amigos." />
        ) : (
          list.map((c) => (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              onPress={() => router.push(`/circle/${c.id}`)}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={font.h2}>{c.name}</Text>
                <Text style={font.small}>
                  {c.members.length === 0 ? 'Sin miembros' : `${c.members.length} ${c.members.length === 1 ? 'persona' : 'personas'}`}
                </Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          ))
        )}
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.xl, paddingBottom: space.xxl * 2, gap: space.md },
  newRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  createBtn: { minHeight: 48, paddingHorizontal: space.lg, marginBottom: space.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chevron: { fontSize: 24, color: colors.muted },
});
