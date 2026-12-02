import { Linking, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { confirm } from '@/lib/confirm';
import { formatPrice, priorityLabel } from '@/lib/format';
import { Button, Chip, ErrorText, Loading, Page } from '@/components/ui';
import { colors, font, MAX_WIDTH, radius, shadow, space } from '@/theme';

export default function WishDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { width } = useWindowDimensions();
  const imageWidth = Math.min(width, MAX_WIDTH);

  const { data: wish, isPending, error } = useQuery({ queryKey: ['wish', id], queryFn: () => api.wishes.get(id) });
  const isOwner = wish?.ownerId === user?.id;
  const { data: myLists = [] } = useQuery({ queryKey: ['lists', 'mine'], queryFn: api.lists.mine, enabled: isOwner });

  const remove = useMutation({
    mutationFn: () => api.wishes.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishes'] });
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: ['tags'] });
      router.back();
    },
  });

  const refreshWish = () =>
    Promise.all([queryClient.invalidateQueries({ queryKey: ['wish', id] }), queryClient.invalidateQueries({ queryKey: ['wishes'] })]);
  const reserve = useMutation({ mutationFn: () => api.wishes.reserve(id), onSuccess: refreshWish });
  const unreserve = useMutation({ mutationFn: () => api.wishes.unreserve(id), onSuccess: refreshWish });
  const favorite = useMutation({
    mutationFn: (on: boolean) => (on ? api.wishes.favorite(id) : api.wishes.unfavorite(id)),
    onSuccess: refreshWish,
  });
  const giftError = reserve.error?.message ?? unreserve.error?.message ?? favorite.error?.message;

  if (isPending) return <Loading />;
  if (!wish) return <ErrorText message={error?.message ?? 'No encontrado'} />;

  const price = formatPrice(wish.price, wish.currency);
  const lists = myLists.filter((l) => wish.listIds.includes(l.id));

  return (
    <Page>
      <Stack.Screen
        options={{
          title: '',
          headerRight: isOwner
            ? () => (
                <Pressable onPress={() => router.push({ pathname: '/wish/form', params: { id } })} hitSlop={10}>
                  <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 16 }}>Editar</Text>
                </Pressable>
              )
            : undefined,
        }}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: space.xxl }}>
        {wish.images.length > 0 ? (
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
            {wish.images.map((img) => (
              <Image key={img.id} source={img.url} style={{ width: imageWidth, height: imageWidth * 0.85 }} contentFit="cover" />
            ))}
          </ScrollView>
        ) : (
          <View style={[styles.placeholder, { height: imageWidth * 0.5 }]}>
            <Text style={{ fontSize: 64 }}>🎁</Text>
          </View>
        )}

        <View style={styles.body}>
          <Text style={font.title}>{wish.title}</Text>
          <View style={styles.row}>
            {price ? <Text style={styles.price}>{price}</Text> : null}
            <Text style={styles.stars}>{priorityLabel[wish.priority]}</Text>
          </View>
          {wish.status !== 'Wished' ? <Text style={styles.status}>{wish.status === 'Received' ? '✓ Ya lo recibió' : 'Archivado'}</Text> : null}

          {wish.description ? <Text style={[font.body, { lineHeight: 22 }]}>{wish.description}</Text> : null}

          {wish.notes ? (
            <View style={styles.notes}>
              <Text style={styles.sectionLabel}>Detalles</Text>
              <Text style={font.body}>{wish.notes}</Text>
            </View>
          ) : null}

          {wish.links.length > 0 ? (
            <View style={{ gap: space.sm }}>
              <Text style={styles.sectionLabel}>Dónde comprarlo</Text>
              {wish.links.map((link) => (
                <Pressable key={link.id} style={styles.link} onPress={() => Linking.openURL(link.url)} accessibilityRole="link">
                  <Text style={styles.linkStore} numberOfLines={1}>
                    🛒 {link.store ?? link.url}
                  </Text>
                  {link.price != null ? <Text style={styles.linkPrice}>{formatPrice(link.price, wish.currency)}</Text> : null}
                  <Text style={{ color: colors.primary }}>›</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          {wish.tags.length > 0 ? (
            <View style={styles.wrap}>
              {wish.tags.map((t) => (
                <Chip key={t} label={`#${t}`} />
              ))}
            </View>
          ) : null}

          {!isOwner && wish.viewer ? (
            <View style={{ gap: space.sm }}>
              <ErrorText message={giftError} />
              {wish.status === 'Wished' && !wish.viewer.isReservedByOther ? (
                wish.viewer.isReservedByMe ? (
                  <Button
                    title="Ya no lo regalo yo"
                    variant="secondary"
                    loading={unreserve.isPending}
                    onPress={() => unreserve.mutate()}
                  />
                ) : (
                  <Button title="🎁 Lo regalo yo" loading={reserve.isPending} onPress={() => reserve.mutate()} />
                )
              ) : null}
              {wish.viewer.isReservedByMe ? <Text style={styles.status}>Lo regalas tú. Nadie más lo sabe.</Text> : null}
              {wish.viewer.isReservedByOther ? <Text style={font.small}>Otra persona ya lo regala.</Text> : null}
              <Button
                title={wish.viewer.isFavorite ? '★ Quitar de favoritos' : '☆ Guardar en favoritos'}
                variant="secondary"
                loading={favorite.isPending}
                onPress={() => favorite.mutate(!wish.viewer?.isFavorite)}
              />
            </View>
          ) : null}

          {isOwner ? (
            <>
              <View style={{ gap: space.sm }}>
                <Text style={styles.sectionLabel}>En tus listas</Text>
                {lists.length ? (
                  <View style={styles.wrap}>
                    {lists.map((l) => (
                      <Chip key={l.id} label={l.title} onPress={() => router.push(`/list/${l.id}`)} />
                    ))}
                  </View>
                ) : (
                  <Text style={font.small}>No está en ninguna lista: solo tú lo ves.</Text>
                )}
              </View>
              <ErrorText message={remove.error?.message} />
              <Button
                title="Borrar deseo"
                variant="danger"
                loading={remove.isPending}
                onPress={async () => {
                  if (await confirm('¿Borrar este deseo?', 'Se quitará de todas tus listas.')) remove.mutate();
                }}
              />
            </>
          ) : null}
        </View>
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  placeholder: { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  body: { padding: space.xl, gap: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, flexWrap: 'wrap' },
  price: { fontSize: 24, fontWeight: '800', color: colors.primary },
  stars: { color: colors.gold, fontWeight: '600' },
  status: { color: colors.success, fontWeight: '700' },
  notes: { backgroundColor: colors.card, padding: space.lg, borderRadius: radius.md, gap: space.xs },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.card,
    padding: space.lg,
    borderRadius: radius.md,
    ...shadow,
  },
  linkStore: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  linkPrice: { fontWeight: '700', color: colors.primary },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
