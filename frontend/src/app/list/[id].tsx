import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { visibilityInfo } from '@/lib/format';
import { Avatar, Badge, Button, Empty, Fab, Loading, Page } from '@/components/ui';
import { GiftsBar, GIFTS_BAR_SPACE } from '@/components/GiftsBar';
import { WishFeed } from '@/components/WishFeed';
import { WishFilters, type Filters } from '@/components/WishFilters';
import { colors, font, radius, shadow, space } from '@/theme';

export default function ListDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [filters, setFilters] = useState<Filters>({});
  const { data: list, isPending, error } = useQuery({ queryKey: ['lists', id], queryFn: () => api.lists.get(id) });

  if (isPending) return <Loading />;
  if (!list)
    return (
      <Page>
        <Empty
          emoji="🔒"
          title="Esta lista no está disponible"
          text={error?.message ?? 'Puede que la hayan borrado o que ya no la compartan contigo.'}
          action={<Button title="Volver" variant="secondary" onPress={() => router.back()} />}
        />
      </Page>
    );

  const vis = visibilityInfo[list.visibility];
  const firstName = list.owner.displayName.split(' ')[0];
  const header = (
    <View style={{ gap: space.md, marginBottom: space.sm }}>
      <View style={styles.hero}>
        {!list.isOwner ? (
          <Pressable style={styles.owner} onPress={() => router.push(`/user/${list.owner.username}`)} accessibilityRole="link">
            <Avatar name={list.owner.displayName} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={styles.ownerName}>{list.owner.displayName}</Text>
              <Text style={font.small}>Estos son los deseos de {firstName}. Elige uno.</Text>
            </View>
          </Pressable>
        ) : null}
        <Text style={font.title}>{list.title}</Text>
        {list.description ? <Text style={font.body}>{list.description}</Text> : null}
        <View style={styles.meta}>
          {list.isOwner ? <Badge label={`${vis.icon} ${vis.label}`} tone="gold" /> : null}
          {list.occasion ? <Badge label={`🎉 ${list.occasion}`} tone="gold" /> : null}
          {list.eventDate ? <Badge label={`📅 ${new Date(list.eventDate).toLocaleDateString('es-ES')}`} tone="gold" /> : null}
          <Badge label={`${list.wishCount} ${list.wishCount === 1 ? 'deseo' : 'deseos'}`} tone="gold" />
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
        bottomSpace={GIFTS_BAR_SPACE}
      />
      {list.isOwner ? <Fab onPress={() => router.push({ pathname: '/wish/form', params: { listId: id } })} /> : <GiftsBar />}
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.panel, borderRadius: radius.lg, padding: space.lg, gap: space.sm, ...shadow },
  owner: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingBottom: space.sm, marginBottom: space.xs, borderBottomWidth: 1, borderBottomColor: colors.border },
  ownerName: { fontSize: 15, fontWeight: '800', color: colors.heading },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs },
});
