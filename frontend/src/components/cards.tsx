import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Image } from 'expo-image';
import { colors, fonts, radius, space } from '@/theme';
import { formatPrice, visibilityInfo } from '@/lib/format';
import type { Wish, WishList } from '@/lib/types';
import { Badge } from './ui';
import { Icon } from './Icon';

const priorityLabelShort = { High: 'Lo quiero mucho', Medium: 'Me gustaría', Low: 'Si sobra' } as const;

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
        <View style={styles.meta}>
          <Icon name="star" size={11} color={colors.primary} />
          <Text style={styles.store} numberOfLines={1}>
            {priorityLabelShort[wish.priority]}
            {store ? `   ·   ${store}` : ''}
          </Text>
        </View>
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
            <Icon name="gift-outline" size={36} color={colors.white} />
          </View>
        )}
        {wish.viewer?.isFavorite ? (
          <View style={styles.heart}>
            <Icon name="star" size={13} color={colors.onAccent} />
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
      style={({ pressed }) => [styles.list, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
      accessibilityLabel={list.title}
    >
      <View style={styles.mosaic}>
        {images.length === 0 ? (
          <View style={[styles.mosaicFull, styles.placeholder]}>
            <Icon name="gift-outline" size={40} color={colors.white} />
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
      <View style={[styles.info, { padding: space.md }]}>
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
    alignItems: 'stretch',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    overflow: 'hidden',
    minHeight: 112,
  },
  wishText: { flex: 1, gap: 4, padding: space.md, paddingLeft: space.lg, justifyContent: 'center' },
  thumb: { width: '44%', borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.primary },
  image: { width: '100%', height: '100%' },
  placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  badgeSpot: { position: 'absolute', top: 8, left: 8, right: 8, flexDirection: 'row' },
  heart: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { paddingHorizontal: 6, paddingTop: space.sm, paddingBottom: 4, gap: 2 },
  title: { fontSize: 15, fontFamily: fonts.title, color: colors.cardText, lineHeight: 18 },
  price: { fontSize: 15, fontFamily: fonts.semibold, color: colors.primary },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  store: { fontSize: 11, fontFamily: fonts.regular, color: colors.cardMuted, flexShrink: 1 },
  list: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, overflow: 'hidden' },
  mosaic: {
    aspectRatio: 1.15,
    borderRadius: radius.lg,
    overflow: 'hidden',
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.primary,
  },
  mosaicFull: { width: '100%', height: '100%' },
  mosaicTile: { width: '50%', height: '50%' },
});
