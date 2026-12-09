import { FlatList, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { ListCard } from '@/components/cards';
import { Button, Empty, ErrorText, Fab, Loading, Page, ScreenHeader } from '@/components/ui';
import { space, TAB_BAR_SPACE, WIDE } from '@/theme';
import { useTourTarget } from '@/lib/tour';

export default function MyListsScreen() {
  const tourAddList = useTourTarget('add-list');
  const { data, isPending, error, refetch, isRefetching } = useQuery({ queryKey: ['lists', 'mine'], queryFn: api.lists.mine });

  const columns = useWindowDimensions().width >= WIDE ? 2 : 1;

  if (isPending) return <Loading />;

  return (
    <Page header={<ScreenHeader title="Mis listas" subtitle="Agrupa tus deseos y decide quién los ve" />}>
      <FlatList
        key={columns}
        data={data ?? []}
        keyExtractor={(l) => l.id}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? { gap: space.xl } : undefined}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.md, gap: space.xs, paddingBottom: TAB_BAR_SPACE, flexGrow: 1 }}
        renderItem={({ item }) => (
          <View style={{ flex: 1 / columns }}>
            <ListCard list={item} onPress={() => router.push(`/list/${item.id}`)} />
          </View>
        )}
        ListHeaderComponent={
          <ErrorText message={error?.message} />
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
      <Fab ref={tourAddList} onPress={() => router.push('/list/form')} testID="add-list" />
    </Page>
  );
}
