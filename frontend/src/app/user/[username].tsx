import { FlatList, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ListCard } from '@/components/cards';
import { Empty, ErrorText, Loading, Page } from '@/components/ui';
import { colors, font, radius, space } from '@/theme';

export default function UserProfileScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const profile = useQuery({ queryKey: ['user', username], queryFn: () => api.users.get(username) });
  const lists = useQuery({ queryKey: ['lists', 'user', username], queryFn: () => api.users.lists(username) });

  if (profile.isPending) return <Loading />;
  if (!profile.data) return <ErrorText message={profile.error?.message ?? 'Usuario no encontrado'} />;
  const user = profile.data;

  return (
    <Page>
      <FlatList
        data={lists.data ?? []}
        keyExtractor={(l) => l.id}
        numColumns={2}
        columnWrapperStyle={{ gap: space.md }}
        contentContainerStyle={{ padding: space.lg, gap: space.md, flexGrow: 1 }}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{user.displayName.charAt(0).toUpperCase()}</Text>
            </View>
            <Text style={font.title}>{user.displayName}</Text>
            <Text style={font.small}>@{user.username}</Text>
            <ErrorText message={lists.error?.message} />
          </View>
        }
        renderItem={({ item }) => (
          <View style={{ flex: 1 / 2 }}>
            <ListCard list={item} onPress={() => router.push(`/list/${item.id}`)} />
          </View>
        )}
        ListEmptyComponent={lists.isPending ? <Loading /> : <Empty emoji="🔒" title="No hay listas visibles" text={`${user.displayName} no tiene listas que puedas ver.`} />}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: space.xs, marginBottom: space.lg },
  avatar: { width: 84, height: 84, borderRadius: radius.pill, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 36, fontWeight: '800', color: colors.primary },
});
