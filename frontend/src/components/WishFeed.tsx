import type { ReactElement } from 'react';
import { ActivityIndicator, FlatList, RefreshControl } from 'react-native';
import { useInfiniteQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { api } from '@/lib/api';
import { colors, space } from '@/theme';
import type { WishQuery } from '@/lib/types';
import { WishCard } from './cards';
import { Empty, ErrorText } from './ui';

/** Lista paginada (scroll infinito) de deseos para una consulta. */
export function WishFeed({
  query,
  header,
  emptyTitle = 'No hay deseos',
  emptyText,
}: {
  query: WishQuery;
  header?: ReactElement;
  emptyTitle?: string;
  emptyText?: string;
}) {
  const result = useInfiniteQuery({
    queryKey: ['wishes', query],
    queryFn: ({ pageParam }) => api.wishes.search({ ...query, page: pageParam, pageSize: 20 }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });

  const items = result.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <FlatList
      data={items}
      keyExtractor={(w) => w.id}
      renderItem={({ item }) => <WishCard wish={item} onPress={() => router.push(`/wish/${item.id}`)} />}
      contentContainerStyle={{ padding: space.lg, paddingBottom: 100, flexGrow: 1 }}
      ListHeaderComponent={
        <>
          {header}
          <ErrorText message={result.error?.message} />
        </>
      }
      ListEmptyComponent={
        result.isPending ? <ActivityIndicator color={colors.primary} /> : <Empty emoji="🎁" title={emptyTitle} text={emptyText} />
      }
      ListFooterComponent={result.isFetchingNextPage ? <ActivityIndicator color={colors.primary} /> : undefined}
      onEndReached={() => result.hasNextPage && !result.isFetchingNextPage && result.fetchNextPage()}
      onEndReachedThreshold={0.4}
      refreshControl={<RefreshControl refreshing={result.isRefetching && !result.isFetchingNextPage} onRefresh={() => void result.refetch()} tintColor={colors.primary} />}
      keyboardShouldPersistTaps="handled"
    />
  );
}
