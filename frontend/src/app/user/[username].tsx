import { FlatList, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ListCard } from '@/components/cards';
import { GiftsBar, GIFTS_BAR_SPACE } from '@/components/GiftsBar';
import { Avatar, Button, Empty, ErrorText, Loading, Page } from '@/components/ui';
import { colors, font, radius, shadow, space } from '@/theme';

export default function UserProfileScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const profile = useQuery({ queryKey: ['user', username], queryFn: () => api.users.get(username) });
  const lists = useQuery({ queryKey: ['lists', 'user', username], queryFn: () => api.users.lists(username) });

  if (profile.isPending) return <Loading />;
  if (!profile.data)
    return (
      <Page>
        <Empty
          emoji="🧭"
          title="No encontramos a esa persona"
          text={profile.error?.message}
          action={<Button title="Volver" variant="secondary" onPress={() => router.back()} />}
        />
      </Page>
    );
  const user = profile.data;
  const firstName = user.displayName.split(' ')[0];

  return (
    <Page>
      <FlatList
        data={lists.data ?? []}
        keyExtractor={(l) => l.id}
        numColumns={2}
        columnWrapperStyle={{ gap: space.md }}
        contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: GIFTS_BAR_SPACE, flexGrow: 1 }}
        ListHeaderComponent={
          <View style={{ gap: space.md }}>
            <View style={styles.person}>
              <Avatar name={user.displayName} size={56} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{user.displayName}</Text>
                <Text style={font.small}>
                  Estos son los deseos de {firstName}. Elige uno 🎁
                </Text>
              </View>
            </View>
            <ErrorText message={lists.error?.message} />
          </View>
        }
        renderItem={({ item }) => (
          <View style={{ flex: 1 / 2 }}>
            <ListCard list={item} onPress={() => router.push(`/list/${item.id}`)} />
          </View>
        )}
        ListEmptyComponent={
          lists.isPending ? <Loading /> : <Empty emoji="🔒" title="No hay listas visibles" text={`${user.displayName} no tiene listas que puedas ver.`} />
        }
      />
      <GiftsBar />
    </Page>
  );
}

const styles = StyleSheet.create({
  person: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.panel, borderRadius: radius.lg, padding: space.lg, ...shadow },
  name: { fontSize: 18, fontWeight: '800', color: colors.heading },
});
