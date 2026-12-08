import { FlatList, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ListCard } from '@/components/cards';
import { Button, Empty, ErrorText, Fab, Loading, Page, ScreenHeader } from '@/components/ui';
import { space, TAB_BAR_SPACE } from '@/theme';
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
        contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.md, paddingBottom: TAB_BAR_SPACE, flexGrow: 1 }}
        renderItem={({ item }) => (
          <View style={{ flex: 1 / 2 }}>
            <ListCard list={item} onPress={() => router.push(`/list/${item.id}`)} />
          </View>
        )}
        ListHeaderComponent={
          <View>
            <ScreenHeader title="Mis listas" subtitle="Agrupa tus deseos y decide quién los ve" />
            <ErrorText message={error?.message} />
          </View>
        }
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
      <Fab ref={tourAddList} onPress={() => router.push('/list/form')} testID="add-list" bottom={96} />
    </Page>
  );
}
