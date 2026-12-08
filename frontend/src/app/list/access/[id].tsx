import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { AccessEffect, AccessRuleInput, Circle, Friend, ListAccess, PublicUser } from '@/lib/types';
import { Button, Chip, ErrorText, Loading, Page } from '@/components/ui';
import { PersonRow, SectionTitle } from '@/components/people';
import { colors, font, radius, space } from '@/theme';

type Choice = AccessEffect | 'None';
// Clave única por sujeto: "User:<id>" o "Circle:<id>".
type Rules = Record<string, Choice>;

const CHOICES: { value: Choice; label: string }[] = [
  { value: 'None', label: 'Sin regla' },
  { value: 'Allow', label: 'Permitir' },
  { value: 'Deny', label: 'Bloquear' },
];

export default function ListAccessScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const access = useQuery({ queryKey: ['lists', id, 'access'], queryFn: () => api.lists.access(id) });
  const friends = useQuery({ queryKey: ['friends'], queryFn: api.friends.list });
  const circles = useQuery({ queryKey: ['circles'], queryFn: api.circles.mine });

  if (access.isPending || friends.isPending || circles.isPending) return <Loading />;
  if (!access.data) return <ErrorText message={access.error?.message ?? 'Lista no encontrada.'} />;

  return (
    <AccessEditor
      listId={id}
      access={access.data}
      friends={friends.data ?? []}
      circles={circles.data ?? []}
    />
  );
}

function initialRules(access: ListAccess): { rules: Rules; people: Record<string, PublicUser> } {
  const rules: Rules = {};
  const people: Record<string, PublicUser> = {};
  for (const r of access.rules) {
    if (r.user) {
      rules[`User:${r.user.id}`] = r.effect;
      people[r.user.id] = r.user;
    }
    if (r.circle) rules[`Circle:${r.circle.id}`] = r.effect;
  }
  return { rules, people };
}

function AccessEditor({
  listId,
  access,
  friends,
  circles,
}: {
  listId: string;
  access: ListAccess;
  friends: Friend[];
  circles: Circle[];
}) {
  const queryClient = useQueryClient();
  const [initial] = useState(() => initialRules(access));
  const [rules, setRules] = useState<Rules>(initial.rules);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const setChoice = (key: string, value: Choice) => setRules((prev) => ({ ...prev, [key]: value }));

  const choiceRow = (key: string) => (
    <View style={styles.chips}>
      {CHOICES.map((c) => (
        <Chip key={c.value} label={c.label} selected={(rules[key] ?? 'None') === c.value} onPress={() => setChoice(key, c.value)} />
      ))}
    </View>
  );

  // Amigos + personas con regla que ya no son amigas (para no perderlas al guardar).
  const friendUsers = friends.map((f) => f.user);
  const extraUsers = Object.values(initial.people).filter((p) => !friendUsers.some((f) => f.id === p.id));

  const save = async () => {
    setBusy(true);
    setError(null);
    const inputs: AccessRuleInput[] = [];
    for (const [key, choice] of Object.entries(rules)) {
      if (choice === 'None') continue;
      const [kind, subjectId] = key.split(':');
      inputs.push({ subjectType: kind === 'User' ? 'User' : 'Circle', subjectId, effect: choice });
    }
    try {
      await api.lists.setAccess(listId, inputs);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['lists'] }),
        queryClient.invalidateQueries({ queryKey: ['wishes'] }),
      ]);
      router.back();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page>
      <Stack.Screen options={{ title: 'Quién ve la lista' }} />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <ErrorText message={error} />
        {access.visibility !== 'Custom' ? (
          <Text style={[font.small, styles.notice]}>
            Esta lista no es Personalizada, así que «Permitir» no se aplica todavía. Cambia su visibilidad a «Personalizada» para que funcione. «Bloquear» funciona en cualquier visibilidad.
          </Text>
        ) : null}
        <Text style={font.small}>«Bloquear» siempre gana, incluso si la persona está en un círculo permitido.</Text>

        <SectionTitle>Círculos</SectionTitle>
        {circles.length === 0 ? (
          <Text style={font.small}>No tienes círculos. Puedes crearlos desde Amigos.</Text>
        ) : (
          circles.map((c) => (
            <View key={c.id} style={{ gap: space.xs, marginBottom: space.sm }}>
              <Text style={styles.name}>{c.name}</Text>
              {choiceRow(`Circle:${c.id}`)}
            </View>
          ))
        )}

        <SectionTitle>Amigos</SectionTitle>
        {friendUsers.length === 0 ? <Text style={font.small}>Aún no tienes amigos.</Text> : null}
        {friendUsers.map((u) => (
          <View key={u.id} style={{ gap: space.sm, marginBottom: space.sm }}>
            <PersonRow user={u} />
            {choiceRow(`User:${u.id}`)}
          </View>
        ))}

        {extraUsers.length > 0 ? (
          <>
            <SectionTitle>Otras personas con regla</SectionTitle>
            {extraUsers.map((u) => (
              <View key={u.id} style={{ gap: space.sm, marginBottom: space.sm }}>
                <PersonRow user={u} />
                {choiceRow(`User:${u.id}`)}
              </View>
            ))}
          </>
        ) : null}

        <Button title="Guardar" onPress={save} loading={busy} style={{ marginTop: space.xl }} />
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.xl, paddingBottom: space.xxl * 2, gap: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  notice: { backgroundColor: colors.primarySoft, padding: space.md, borderRadius: radius.md },
});
