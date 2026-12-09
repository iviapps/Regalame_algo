import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '@/components/Text';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { CategoryIcon } from '@/components/CategoryIcon';
import { ListPicker } from '@/components/ListPicker';
import type { Wish } from '@/lib/types';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { confirm } from '@/lib/confirm';
import { formatPrice, priorityLabel, wishAudience, visibilityInfo } from '@/lib/format';
import { Badge, Button, Chip, Dialog, Empty, ErrorText, Loading, Page, useWide } from '@/components/ui';
import { colors, font, MAX_WIDTH, radius, shadow, space } from '@/theme';

export default function WishDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { width } = useWindowDimensions();
  const wide = useWide();
  // En PC la foto va en una columna a la izquierda con tamaño fijo; en móvil ocupa el ancho.
  const imageWidth = wide ? 400 : Math.min(width, MAX_WIDTH) - space.lg * 2;
  const [page, setPage] = useState(0);
  // Avisos tras pulsar «Lo regalo yo»: reservado o ya no disponible.
  const [dialog, setDialog] = useState<'reserved' | 'taken' | null>(null);
  // Hoja para cambiar en qué listas está (y por tanto quién lo ve).
  const [moving, setMoving] = useState<string[] | null>(null);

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
  const reserve = useMutation({
    mutationFn: () => api.wishes.reserve(id),
    onSuccess: async () => {
      await refreshWish();
      setDialog('reserved');
    },
    onError: async (e) => {
      // 409: otra persona lo reservó mientras lo mirabas.
      if (e instanceof ApiError && e.status === 409) {
        await refreshWish();
        setDialog('taken');
      }
    },
  });
  const moveLists = useMutation({
    mutationFn: ({ wish, listIds }: { wish: Wish; listIds: string[] }) => api.wishes.update(id, { ...wishToInput(wish), listIds }),
    onSuccess: async () => {
      await Promise.all([refreshWish(), queryClient.invalidateQueries({ queryKey: ['lists'] })]);
      setMoving(null);
    },
  });
  const unreserve = useMutation({ mutationFn: () => api.wishes.unreserve(id), onSuccess: refreshWish });
  const favorite = useMutation({
    mutationFn: (on: boolean) => (on ? api.wishes.favorite(id) : api.wishes.unfavorite(id)),
    onSuccess: refreshWish,
  });
  const reserveError = reserve.error instanceof ApiError && reserve.error.status === 409 ? null : reserve.error?.message;
  const giftError = reserveError ?? unreserve.error?.message ?? favorite.error?.message;

  if (isPending) return <Loading />;
  if (!wish)
    return (
      <Page>
        <Empty
          emoji="🎁"
          title="Este deseo ya no está disponible"
          text={error instanceof ApiError && error.status === 404 ? 'Puede que lo hayan borrado o que ya no lo compartan contigo.' : error?.message}
          action={<Button title="Ver otros deseos" onPress={() => router.back()} />}
        />
      </Page>
    );

  const price = formatPrice(wish.price, wish.currency);
  const lists = myLists.filter((l) => wish.listIds.includes(l.id));
  const audience = wishAudience(wish.listIds, myLists);
  const hasImages = wish.images.length > 0;
  // Sin foto: un recuadro contenido con el icono de la categoría, no un bloque gigante.
  const imageHeight = hasImages ? imageWidth * (wide ? 1 : 0.82) : wide ? 320 : 200;

  return (
    <Page>
      <Stack.Screen
        options={{
          title: '',
          headerRight: isOwner
            ? () => (
                <Pressable onPress={() => router.push({ pathname: '/wish/form', params: { id } })} hitSlop={10}>
                  <Text style={{ color: colors.white, fontWeight: '700', fontSize: 16 }}>Editar</Text>
                </Pressable>
              )
            : undefined,
        }}
      />
      <ScrollView
        contentContainerStyle={[
          { padding: space.lg, paddingBottom: space.xxl, gap: space.lg },
          wide && { flexDirection: 'row', alignItems: 'flex-start', padding: space.xxl, gap: space.xxl },
        ]}
      >
        <View style={[styles.imageBox, { height: imageHeight }, wide && { width: imageWidth }]}>
          {wish.images.length > 0 ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / imageWidth))}
              onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / imageWidth))}
              scrollEventThrottle={100}
            >
              {wish.images.map((img) => (
                <Image key={img.id} source={img.url} style={{ width: imageWidth, height: imageHeight }} contentFit="cover" />
              ))}
            </ScrollView>
          ) : (
            <View style={styles.placeholder}>
              <CategoryIcon category={wish.category} size={wide ? 150 : 110} />
            </View>
          )}
          {wish.images.length > 1 ? (
            <View style={styles.dots}>
              {wish.images.map((img, i) => (
                <View key={img.id} style={[styles.dot, i === page && styles.dotActive]} />
              ))}
            </View>
          ) : null}
        </View>

        <View style={[{ gap: space.lg }, wide && { flex: 1 }]}>
        <View style={{ gap: space.sm }}>
          <View style={styles.badges}>
            <Badge label={priorityLabel[wish.priority]} tone="gold" />
            {wish.status === 'Received' ? <Badge label="✓ Ya lo recibió" tone="success" /> : null}
            {wish.status === 'Archived' ? <Badge label="Archivado" tone="dark" /> : null}
            {wish.viewer?.isReservedByOther ? <Badge label="Reservado por otra persona" tone="dark" /> : null}
          </View>
          <Text style={font.title}>{wish.title}</Text>
          {price ? <Text style={styles.price}>{price}</Text> : null}
          {wish.description ? <Text style={[font.body, { color: colors.muted }]}>{wish.description}</Text> : null}
        </View>

        {!isOwner && wish.viewer ? (
          <View style={{ gap: space.sm }}>
            <ErrorText message={giftError} />
            {wish.viewer.isReservedByMe ? (
              <View style={styles.reservedBox}>
                <Text style={styles.reservedTitle}>🎁 Lo regalas tú</Text>
                <Text style={font.small}>Nadie más lo sabe, y menos quien lo pidió.</Text>
              </View>
            ) : null}
            {wish.status === 'Wished' && !wish.viewer.isReservedByOther ? (
              wish.viewer.isReservedByMe ? (
                <Button title="Ya no lo regalo yo" variant="secondary" loading={unreserve.isPending} onPress={() => unreserve.mutate()} />
              ) : (
                <Button title="🎁 Lo regalo yo" loading={reserve.isPending} onPress={() => reserve.mutate()} testID="reserve" />
              )
            ) : null}
            {wish.viewer.isReservedByOther ? (
              <Text style={[font.small, { textAlign: 'center' }]}>Otra persona ya lo va a regalar. Elige otro deseo.</Text>
            ) : null}
            <Button
              title={wish.viewer.isFavorite ? '♥ Quitar de favoritos' : '♡ Guardar en favoritos'}
              variant="secondary"
              loading={favorite.isPending}
              onPress={() => favorite.mutate(!wish.viewer?.isFavorite)}
            />
          </View>
        ) : null}

        {wish.notes ? (
          <View style={styles.block}>
            <Text style={font.overline}>Detalles</Text>
            <Text style={font.body}>{wish.notes}</Text>
          </View>
        ) : null}

        {wish.links.length > 0 ? (
          <View style={{ gap: space.sm }}>
            <Text style={font.overline}>Dónde comprarlo</Text>
            {wish.links.map((link) => (
              <Pressable
                key={link.id}
                style={({ pressed }) => [styles.link, pressed && { opacity: 0.85 }]}
                onPress={() => Linking.openURL(link.url)}
                accessibilityRole="link"
              >
                <View style={styles.linkIcon}>
                  <Text>🛒</Text>
                </View>
                <Text style={styles.linkStore} numberOfLines={1}>
                  {link.store ?? link.url}
                </Text>
                {link.price != null ? <Text style={styles.linkPrice}>{formatPrice(link.price, wish.currency)}</Text> : null}
                <Text style={styles.chevron}>›</Text>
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

        {isOwner ? (
          <>
            <View style={styles.audienceBox}>
              <Text style={font.overline}>¿Quién lo ve?</Text>
              <Text style={styles.audienceLabel}>
                {audience.icon} {audience.label}
              </Text>
              <Text style={font.small}>{audience.help}</Text>
              {lists.length ? (
                <View style={styles.wrap}>
                  {lists.map((l) => (
                    <Chip key={l.id} label={`${visibilityInfo[l.visibility].icon} ${l.title}`} onPress={() => router.push(`/list/${l.id}`)} />
                  ))}
                </View>
              ) : null}
              <Button title="Cambiar quién lo ve" variant="secondary" size="sm" onPress={() => setMoving(wish.listIds)} style={{ alignSelf: 'flex-start' }} />
            </View>
            <Dialog visible={moving !== null} emoji="🔒" title="¿En qué listas va?" text="Lo ve quien puede ver alguna de sus listas." onClose={() => setMoving(null)}>
              <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ paddingBottom: space.sm }}>
                <ListPicker selected={moving ?? []} onChange={setMoving} />
              </ScrollView>
              <ErrorText message={moveLists.error?.message} />
              <Button title="Guardar" onPress={() => moveLists.mutate({ wish, listIds: moving ?? [] })} loading={moveLists.isPending} />
            </Dialog>
            <ErrorText message={remove.error?.message} />
            <Button title="Editar deseo" onPress={() => router.push({ pathname: '/wish/form', params: { id } })} />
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

      <Dialog
        visible={dialog === 'reserved'}
        emoji="🎉"
        title="¡Deseo reservado!"
        text="Lo regalas tú. Nadie más lo sabe, y quien lo pidió no verá quién se lo regala."
        onClose={() => setDialog(null)}
      >
        <Button title="Ver otros deseos" onPress={() => { setDialog(null); router.back(); }} />
        <Button title="Lo que vas a regalar" variant="secondary" onPress={() => { setDialog(null); router.push('/gifts'); }} />
      </Dialog>
      <Dialog
        visible={dialog === 'taken'}
        emoji="🎁"
        title="Este deseo ya no está disponible"
        text="Otra persona lo acaba de reservar. Echa un vistazo a sus otros deseos."
        onClose={() => setDialog(null)}
      >
        <Button title="Ver otros deseos" onPress={() => { setDialog(null); router.back(); }} />
      </Dialog>
    </Page>
  );
}

const styles = StyleSheet.create({
  imageBox: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.primarySoft },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  dots: { position: 'absolute', bottom: space.md, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.6)' },
  dotActive: { width: 20, backgroundColor: colors.white },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  price: { fontSize: 24, fontWeight: '700', color: colors.primary },
  reservedBox: { backgroundColor: colors.goldSoft, borderRadius: radius.md, padding: space.lg, gap: 2 },
  reservedTitle: { fontSize: 16, fontWeight: '800', color: colors.gold },
  block: { backgroundColor: colors.panel, padding: space.lg, borderRadius: radius.lg, gap: space.xs, ...shadow },
  link: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.panel, padding: space.md, borderRadius: radius.lg, ...shadow },
  linkIcon: { width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  linkStore: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.heading },
  linkPrice: { fontWeight: '800', color: colors.text },
  chevron: { fontSize: 24, color: colors.muted },
  audienceBox: { gap: space.sm, backgroundColor: colors.panel, borderRadius: radius.lg, padding: space.lg },
  audienceLabel: { fontSize: 17, fontWeight: '700', color: colors.text },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});

/** Copia el deseo al formato de guardado (el servidor reemplaza el deseo entero). */
function wishToInput(w: Wish) {
  return {
    title: w.title,
    description: w.description,
    notes: w.notes,
    price: w.price,
    currency: w.currency,
    priority: w.priority,
    status: w.status,
    tags: w.tags,
    links: w.links.map((l) => ({ url: l.url, store: l.store, price: l.price })),
    imageUrls: w.images.map((i) => i.url),
    category: w.category,
  };
}
