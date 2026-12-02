import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { visibilityInfo } from '@/lib/format';
import { ErrorText, Fab, Loading, Page } from '@/components/ui';
import { WishFeed } from '@/components/WishFeed';
import { WishFilters, type Filters } from '@/components/WishFilters';
import { colors, font, radius, space } from '@/theme';

export default function ListDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [filters, setFilters] = useState<Filters>({});
  const { data: list, isPending, error } = useQuery({ queryKey: ['lists', id], queryFn: () => api.lists.get(id) });

  if (isPending) return <Loading />;
  if (!list) return <ErrorText message={error?.message ?? 'Lista no encontrada'} />;

  const vis = visibilityInfo[list.visibility];
  const header = (
    <View style={{ gap: space.md }}>
      <View style={styles.hero}>
        <Text style={font.title}>{list.title}</Text>
        {!list.isOwner ? (
          <Pressable onPress={() => router.push(`/user/${list.owner.username}`)}>
            <Text style={styles.owner}>de {list.owner.displayName} · @{list.owner.username}</Text>
          </Pressable>
        ) : null}
        {list.description ? <Text style={font.body}>{list.description}</Text> : null}
        <View style={styles.meta}>
          {list.isOwner ? <Text style={styles.badge}>{vis.icon} {vis.label}</Text> : null}
          {list.occasion ? <Text style={styles.badge}>🎉 {list.occasion}</Text> : null}
          {list.eventDate ? <Text style={styles.badge}>📅 {new Date(list.eventDate).toLocaleDateString('es-ES')}</Text> : null}
          <Text style={styles.badge}>{list.wishCount} {list.wishCount === 1 ? 'deseo' : 'deseos'}</Text>
        </View>
      </View>
      <WishFilters value={filters} onChange={setFilters} manualSort />
    </View>
  );

  return (
    <Page>
      <Stack.Screen
        options={{
          title: '',
          headerRight: list.isOwner
            ? () => (
                <Pressable onPress={() => router.push({ pathname: '/list/form', params: { id } })} hitSlop={10}>
                  <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 16 }}>Editar</Text>
                </Pressable>
              )
            : undefined,
        }}
      />
      <WishFeed
        query={{ ...filters, listId: id, sort: filters.sort ?? 'manual' }}
        header={header}
        emptyTitle="Lista vacía"
        emptyText={list.isOwner ? 'Pulsa + para añadir un deseo a esta lista.' : 'Todavía no ha añadido nada.'}
      />
      {list.isOwner ? <Fab onPress={() => router.push({ pathname: '/wish/form', params: { listId: id } })} /> : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.card, borderRadius: radius.lg, padding: space.lg, gap: space.sm },
  owner: { color: colors.primary, fontWeight: '600' },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  badge: { fontSize: 13, color: colors.text, backgroundColor: colors.primarySoft, paddingHorizontal: space.md, paddingVertical: 4, borderRadius: radius.pill, overflow: 'hidden' },
});
