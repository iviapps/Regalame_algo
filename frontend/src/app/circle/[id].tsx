import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { confirm } from '@/lib/confirm';
import type { Circle, Friend } from '@/lib/types';
import { Button, Chip, Empty, ErrorText, Field, Loading, Page } from '@/components/ui';
import { PersonRow, SectionTitle } from '@/components/people';
import { space } from '@/theme';

export default function CircleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circles = useQuery({ queryKey: ['circles'], queryFn: api.circles.mine });
  const friends = useQuery({ queryKey: ['friends'], queryFn: api.friends.list });

  if (circles.isPending || friends.isPending) return <Loading />;
  const circle = circles.data?.find((c) => c.id === id);
  if (!circle) return <ErrorText message="Círculo no encontrado." />;

  // key: si cambia el círculo, el editor empieza de nuevo con sus datos.
  return <CircleEditor key={circle.id} circle={circle} friends={friends.data ?? []} />;
}

function CircleEditor({ circle, friends }: { circle: Circle; friends: Friend[] }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(circle.name);
  const [selected, setSelected] = useState<Set<string>>(() => new Set(circle.members.map((m) => m.id)));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = () => Promise.all(['circles', 'lists'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));

  const toggle = (userId: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      if (name.trim() !== circle.name) await api.circles.rename(circle.id, name.trim());
      await api.circles.setMembers(circle.id, [...selected]);
      await refresh();
      router.back();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!(await confirm('¿Borrar este círculo?', 'Las listas que lo usaban dejarán de compartirse con sus miembros.'))) return;
    try {
      await api.circles.remove(circle.id);
      await refresh();
      router.back();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Page>
      <Stack.Screen options={{ title: circle.name }} />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <ErrorText message={error} />
        <Field label="Nombre" value={name} onChangeText={setName} maxLength={40} />

        <SectionTitle>Miembros</SectionTitle>
        {friends.length === 0 ? (
          <Empty emoji="🤝" title="Aún no tienes amigos" text="Añade amigos desde la pantalla de amigos para meterlos aquí." />
        ) : (
          friends.map((f) => (
            <View key={f.user.id} style={{ marginBottom: space.sm }}>
              <PersonRow
                user={f.user}
                action={<Chip label={selected.has(f.user.id) ? 'Dentro' : 'Fuera'} selected={selected.has(f.user.id)} onPress={() => toggle(f.user.id)} />}
              />
            </View>
          ))
        )}

        <Button title="Guardar" onPress={save} loading={busy} disabled={!name.trim()} style={{ marginTop: space.xl }} />
        <Button title="Borrar círculo" variant="danger" onPress={remove} style={{ marginTop: space.md }} />
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.xl, paddingBottom: space.xxl * 2, gap: space.xs },
});
