import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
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

/** Tarjeta de deseo para la rejilla de 2 columnas: foto grande, etiqueta, nombre y precio. */
export function WishCard({ wish, onPress }: { wish: Wish; onPress: () => void }) {
  const cover = wish.images[0]?.url;
  const price = formatPrice(wish.price, wish.currency);
  const store = wish.links[0]?.store;
  const badge = wishBadge(wish);
  const unavailable = !!wish.viewer?.isReservedByOther;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.wish, pressed && { transform: [{ scale: 0.98 }] }]}
      accessibilityRole="button"
      accessibilityLabel={wish.title}
    >
      <View style={styles.imageBox}>
        {cover ? (
          <Image source={cover} style={[styles.image, unavailable && { opacity: 0.55 }]} contentFit="cover" transition={150} />
        ) : (
          <LinearGradient colors={[colors.primaryTint, colors.primarySoft]} style={[styles.image, styles.placeholder]}>
            <Text style={{ fontSize: 44 }}>🎁</Text>
          </LinearGradient>
        )}
        {badge ? (
          <View style={styles.badgeSpot}>
            <Badge label={badge.label} tone={badge.tone} />
          </View>
        ) : null}
        {wish.viewer?.isFavorite ? (
          <View style={styles.heart}>
            <Text style={{ fontSize: 13, color: colors.primary }}>♥</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {wish.title}
        </Text>
        <View style={styles.row}>
          <Text style={styles.price} numberOfLines={1}>
            {price ?? ' '}
          </Text>
          <Text style={styles.stars}>{priorityStars[wish.priority]}</Text>
        </View>
        {store ? (
          <Text style={styles.store} numberOfLines={1}>
            {store}
          </Text>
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
          <LinearGradient colors={[colors.primaryTint, colors.primarySoft]} style={[styles.mosaicFull, styles.placeholder]}>
            <Text style={{ fontSize: 40 }}>{list.occasion?.toLowerCase().includes('navidad') ? '🎄' : '🎁'}</Text>
          </LinearGradient>
        ) : images.length === 1 ? (
          <Image source={images[0]} style={styles.mosaicFull} contentFit="cover" />
        ) : (
          images.slice(0, 4).map((url) => <Image key={url} source={url} style={styles.mosaicTile} contentFit="cover" />)
        )}
        {list.isOwner ? (
          <View style={styles.badgeSpot}>
            <Badge label={`${vis.icon} ${vis.label}`} tone="light" />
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
  wish: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, padding: 8, ...shadow },
  imageBox: { borderRadius: 16, overflow: 'hidden', aspectRatio: 1, backgroundColor: colors.surface },
  image: { width: '100%', height: '100%' },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  badgeSpot: { position: 'absolute', top: 8, left: 8, right: 8, flexDirection: 'row' },
  heart: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { paddingHorizontal: 6, paddingTop: space.sm, paddingBottom: 4, gap: 2 },
  title: { fontSize: 14, fontWeight: '700', color: colors.heading, lineHeight: 19 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.xs },
  price: { fontSize: 17, fontWeight: '800', color: colors.text, flexShrink: 1 },
  stars: { color: colors.gold, fontSize: 11 },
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
