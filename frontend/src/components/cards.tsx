import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { colors, radius, shadow, space } from '@/theme';
import { formatPrice, priorityStars, visibilityInfo } from '@/lib/format';
import type { Wish, WishList } from '@/lib/types';
import { Badge } from './ui';

/** Etiqueta de la foto: para el dueño, el estado; para los demás, si sigue disponible. */
function wishBadge(wish: Wish): { label: string; tone: 'light' | 'dark' | 'gold' | 'success' } | null {
  if (wish.status === 'Received') return { label: '✓ Recibido', tone: 'success' };
  if (wish.status === 'Archived') return { label: 'Archivado', tone: 'dark' };
  if (!wish.viewer) return null;
  if (wish.viewer.isReservedByMe) return { label: '🎁 Lo regalas tú', tone: 'gold' };
  if (wish.viewer.isReservedByOther) return { label: 'Reservado', tone: 'dark' };
  return { label: 'Disponible', tone: 'light' };
}

/** Tarjeta de deseo en fila, como las del kit de referencia: texto a la izquierda y foto a la derecha. */
export function WishCard({ wish, onPress }: { wish: Wish; onPress: () => void }) {
  const cover = wish.images[0]?.url;
  const price = formatPrice(wish.price, wish.currency);
  const store = wish.links[0]?.store;
  const badge = wishBadge(wish);
  const unavailable = !!wish.viewer?.isReservedByOther;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.wish, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
      accessibilityLabel={wish.title}
    >
      <View style={styles.wishText}>
        <Text style={styles.title} numberOfLines={2}>
          {wish.title}
        </Text>
        {price ? <Text style={styles.price}>{price}</Text> : null}
        <Text style={styles.store} numberOfLines={1}>
          {priorityStars[wish.priority]}
          {store ? `  ·  ${store}` : ''}
        </Text>
        {badge ? (
          <View style={{ marginTop: 4 }}>
            <Badge label={badge.label} tone={badge.tone} />
          </View>
        ) : null}
      </View>
      <View style={styles.thumb}>
        {cover ? (
          <Image source={cover} style={[styles.image, unavailable && { opacity: 0.45 }]} contentFit="cover" transition={150} />
        ) : (
          <View style={[styles.image, styles.placeholder]}>
            <Text style={{ fontSize: 36 }}>🎁</Text>
          </View>
        )}
        {wish.viewer?.isFavorite ? (
          <View style={styles.heart}>
            <Text style={{ fontSize: 12, color: colors.onAccent }}>♥</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

export function ListCard({ list, onPress }: { list: WishList; onPress: () => void }) {
  const vis = visibilityInfo[list.visibility];
  const images = list.coverImageUrl ? [list.coverImageUrl] : list.previewImages;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.list, pressed && { transform: [{ scale: 0.98 }] }]}
      accessibilityRole="button"
      accessibilityLabel={list.title}
    >
      <View style={styles.mosaic}>
        {images.length === 0 ? (
          <View style={[styles.mosaicFull, styles.placeholder]}>
            <Text style={{ fontSize: 40 }}>{list.occasion?.toLowerCase().includes('navidad') ? '🎄' : '🎁'}</Text>
          </View>
        ) : images.length === 1 ? (
          <Image source={images[0]} style={styles.mosaicFull} contentFit="cover" />
        ) : (
          images.slice(0, 4).map((url) => <Image key={url} source={url} style={styles.mosaicTile} contentFit="cover" />)
        )}
        {list.isOwner ? (
          <View style={styles.badgeSpot}>
            <Badge label={`${vis.icon} ${vis.label}`} tone="dark" />
          </View>
        ) : null}
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {list.title}
        </Text>
        <Text style={styles.store}>
          {list.occasion ? `${list.occasion} · ` : ''}
          {list.wishCount} {list.wishCount === 1 ? 'deseo' : 'deseos'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wish: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 10,
    paddingLeft: space.lg,
    ...shadow,
  },
  wishText: { flex: 1, gap: 3 },
  thumb: { width: 104, height: 104, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.primarySoft },
  image: { width: '100%', height: '100%' },
  placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  badgeSpot: { position: 'absolute', top: 8, left: 8, right: 8, flexDirection: 'row' },
  heart: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { paddingHorizontal: 6, paddingTop: space.sm, paddingBottom: 4, gap: 2 },
  title: { fontSize: 15, fontWeight: '700', color: colors.heading, lineHeight: 20 },
  price: { fontSize: 17, fontWeight: '800', color: colors.accent },
  store: { fontSize: 12, color: colors.muted },
  list: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, padding: 8, ...shadow },
  mosaic: {
    aspectRatio: 1.15,
    borderRadius: 16,
    overflow: 'hidden',
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.primarySoft,
  },
  mosaicFull: { width: '100%', height: '100%' },
  mosaicTile: { width: '50%', height: '50%' },
});
