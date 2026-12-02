import { FlatList, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ListCard } from '@/components/cards';
import { Button, Empty, ErrorText, Fab, Loading, Page } from '@/components/ui';
import { space } from '@/theme';
import { useTourTarget } from '@/lib/tour';

export default function MyListsScreen() {
  const tourAddList = useTourTarget('add-list');
  const { data, isPending, error, refetch, isRefetching } = useQuery({ queryKey: ['lists', 'mine'], queryFn: api.lists.mine });

  if (isPending) return <Loading />;

  return (
    <Page>
      <FlatList
        data={data ?? []}
        keyExtractor={(l) => l.id}
        numColumns={2}
        columnWrapperStyle={{ gap: space.md }}
        contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: 100, flexGrow: 1 }}
        renderItem={({ item }) => (
          <View style={{ flex: 1 / 2 }}>
            <ListCard list={item} onPress={() => router.push(`/list/${item.id}`)} />
          </View>
        )}
        ListHeaderComponent={<ErrorText message={error?.message} />}
        ListEmptyComponent={
          <Empty
            emoji="📋"
            title="Crea tu primera lista"
            text="Por ejemplo «Navidad 2026». Luego decides quién puede verla."
            action={<Button title="Nueva lista" onPress={() => router.push('/list/form')} />}
          />
        }
        onRefresh={refetch}
        refreshing={isRefetching}
      />
      <Fab ref={tourAddList} onPress={() => router.push('/list/form')} testID="add-list" />
    </Page>
  );
}
