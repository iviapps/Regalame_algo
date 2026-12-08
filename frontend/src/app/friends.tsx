import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { confirm } from '@/lib/confirm';
import { Button, Empty, ErrorText, Field, Loading, Page } from '@/components/ui';
import { PersonRow, SectionTitle } from '@/components/people';
import { font, space } from '@/theme';

export default function FriendsScreen() {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const friends = useQuery({ queryKey: ['friends'], queryFn: api.friends.list });
  const requests = useQuery({ queryKey: ['friends', 'requests'], queryFn: api.friends.requests });
  const search = useQuery({
    queryKey: ['users', 'search', query.trim()],
    queryFn: () => api.users.search(query.trim()),
    enabled: query.trim().length >= 2,
  });

  if (friends.isPending || requests.isPending) return <Loading />;

  // Quien ya es amigo o tiene solicitud pendiente no se ofrece en la búsqueda.
  const taken = new Set([
    ...(friends.data ?? []).map((f) => f.user.id),
    ...(requests.data?.incoming ?? []).map((r) => r.user.id),
    ...(requests.data?.outgoing ?? []).map((r) => r.user.id),
  ]);
  const candidates = (search.data ?? []).filter((u) => !taken.has(u.id));

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusyId(id);
    setError(null);
    try {
      await fn();
      // Cambiar amistades afecta a la visibilidad de listas y círculos.
      await Promise.all(['friends', 'lists', 'circles'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
      if (id === 'search') setQuery('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const removeFriend = async (userId: string, name: string) => {
    if (!(await confirm('¿Dejar de ser amigos?', `${name} dejará de ver tus listas de «Amigos» y saldrá de tus círculos.`, 'Quitar'))) return;
    await act(userId, () => api.friends.remove(userId));
  };

  const incoming = requests.data?.incoming ?? [];
  const outgoing = requests.data?.outgoing ?? [];
  const list = friends.data ?? [];

  return (
    <Page>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <ErrorText message={error} />
        <Button title="Mis círculos" variant="secondary" onPress={() => router.push('/circles')} />

        <SectionTitle>Añadir amigos</SectionTitle>
        <Field
          label="Buscar por nombre o @usuario"
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="Ej: ana"
          hint="Escribe al menos 2 letras."
        />
        {candidates.map((u) => (
          <View key={u.id} style={{ marginBottom: space.sm }}>
            <PersonRow
              user={u}
              action={<Button title="Añadir" variant="secondary" loading={busyId === 'search'} onPress={() => act('search', () => api.friends.send(u.username))} style={styles.small} />}
            />
          </View>
        ))}
        {query.trim().length >= 2 && !search.isPending && candidates.length === 0 ? (
          <Text style={font.small}>No hay nadie nuevo con ese nombre.</Text>
        ) : null}

        {incoming.length > 0 ? (
          <>
            <SectionTitle>Solicitudes recibidas</SectionTitle>
            {incoming.map((r) => (
              <View key={r.id} style={{ marginBottom: space.sm }}>
                <PersonRow
                  user={r.user}
                  action={
                    <View style={styles.actions}>
                      <Button title="Aceptar" loading={busyId === r.id} onPress={() => act(r.id, () => api.friends.accept(r.id))} style={styles.small} />
                      <Button title="Rechazar" variant="danger" disabled={busyId === r.id} onPress={() => act(r.id, () => api.friends.cancelRequest(r.id))} style={styles.small} />
                    </View>
                  }
                />
              </View>
            ))}
          </>
        ) : null}

        {outgoing.length > 0 ? (
          <>
            <SectionTitle>Solicitudes enviadas</SectionTitle>
            {outgoing.map((r) => (
              <View key={r.id} style={{ marginBottom: space.sm }}>
                <PersonRow
                  user={r.user}
                  action={<Button title="Cancelar" variant="ghost" loading={busyId === r.id} onPress={() => act(r.id, () => api.friends.cancelRequest(r.id))} style={styles.small} />}
                />
              </View>
            ))}
          </>
        ) : null}

        <SectionTitle>{`Tus amigos (${list.length})`}</SectionTitle>
        {list.length === 0 ? (
          <Empty emoji="👋" title="Aún no tienes amigos" text="Busca a alguien por su @usuario y envíale una solicitud." />
        ) : (
          list.map((f) => (
            <View key={f.user.id} style={{ marginBottom: space.sm }}>
              <PersonRow
                user={f.user}
                onPress={() => router.push(`/user/${f.user.username}`)}
                action={<Button title="Quitar" variant="danger" loading={busyId === f.user.id} onPress={() => removeFriend(f.user.id, f.user.displayName)} style={styles.small} />}
              />
            </View>
          ))
        )}
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.xl, paddingBottom: space.xxl * 2, gap: space.sm },
  actions: { flexDirection: 'row', gap: space.sm },
  small: { minHeight: 36, paddingHorizontal: space.md },
});
