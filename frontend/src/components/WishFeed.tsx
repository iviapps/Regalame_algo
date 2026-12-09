import type { ReactElement } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, useWindowDimensions, View } from 'react-native';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { api } from '@/lib/api';
import { colors, space, TAB_BAR_SPACE, WIDE } from '@/theme';
import type { WishQuery } from '@/lib/types';
import { wishAudience } from '@/lib/format';
import { WishCard } from './cards';
import { Empty, ErrorText } from './ui';

/** Lista paginada (scroll infinito) de deseos para una consulta. */
export function WishFeed({
  query,
  header,
  emptyTitle = 'No hay deseos',
  emptyText,
  emptyEmoji = '🎁',
  bottomSpace = TAB_BAR_SPACE,
}: {
  query: WishQuery;
  header?: ReactElement;
  emptyTitle?: string;
  emptyText?: string;
  emptyEmoji?: string;
  /** Espacio libre al final (barra de pestañas o barra de regalos). */
  bottomSpace?: number;
}) {
  const result = useInfiniteQuery({
    queryKey: ['wishes', query],
    queryFn: ({ pageParam }) => api.wishes.search({ ...query, page: pageParam, pageSize: 20 }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });

  const items = result.data?.pages.flatMap((p) => p.items) ?? [];
  // Para tus deseos (viewer null) enseñamos quién los ve, según las listas en las que están.
  const { data: myLists = [] } = useQuery({ queryKey: ['lists', 'mine'], queryFn: api.lists.mine });
  // En PC, dos columnas de filas para aprovechar el ancho.
  const columns = useWindowDimensions().width >= WIDE ? 2 : 1;

  return (
    <FlatList
      key={columns}
      data={items}
      keyExtractor={(w) => w.id}
      numColumns={columns}
      columnWrapperStyle={columns > 1 ? { gap: space.xl } : undefined}
      renderItem={({ item }) => (
        <View style={{ flex: 1 / columns }}>
          <WishCard
            wish={item}
            audience={item.viewer ? undefined : wishAudience(item.listIds, myLists)}
            onPress={() => router.push(`/wish/${item.id}`)}
          />
        </View>
      )}
      contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: bottomSpace, gap: space.xs, flexGrow: 1 }}
      ListHeaderComponent={
        <>
          {header}
          <ErrorText message={result.error?.message} />
        </>
      }
      ListEmptyComponent={
        result.isPending ? <ActivityIndicator color={colors.primary} /> : <Empty emoji={emptyEmoji} title={emptyTitle} text={emptyText} />
      }
      ListFooterComponent={result.isFetchingNextPage ? <ActivityIndicator color={colors.primary} /> : undefined}
      onEndReached={() => result.hasNextPage && !result.isFetchingNextPage && result.fetchNextPage()}
      onEndReachedThreshold={0.4}
      refreshControl={<RefreshControl refreshing={result.isRefetching && !result.isFetchingNextPage} onRefresh={() => void result.refetch()} tintColor={colors.primary} />}
      keyboardShouldPersistTaps="handled"
    />
  );
}
