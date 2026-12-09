import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Image } from 'expo-image';
import { colors, fonts, space } from '@/theme';
import { formatPrice, visibilityInfo } from '@/lib/format';
import type { Wish, WishList } from '@/lib/types';
import { Badge } from './ui';
import { Icon } from './Icon';
import { CategoryIcon } from './CategoryIcon';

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

/** Fila de deseo: foto cuadrada a la izquierda, título en negrita, datos y flecha. */
/** `audience`: quién lo ve (solo en tus deseos). */
export function WishCard({ wish, onPress, audience }: { wish: Wish; onPress: () => void; audience?: { icon: string; label: string } }) {
  const cover = wish.images[0]?.url;
  const price = formatPrice(wish.price, wish.currency);
  const store = wish.links[0]?.store;
  const badge = wishBadge(wish);
  const unavailable = !!wish.viewer?.isReservedByOther;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.panel }]}
      accessibilityRole="button"
      accessibilityLabel={wish.title}
    >
      <View style={styles.thumb}>
        {cover ? (
          <Image source={cover} style={[styles.image, unavailable && { opacity: 0.45 }]} contentFit="cover" transition={150} />
        ) : (
          <CategoryIcon category={wish.category} size={THUMB} rounded={false} />
        )}
        {wish.viewer?.isFavorite ? (
          <View style={styles.star}>
            <Icon name="star" size={12} color={colors.white} />
          </View>
        ) : null}
      </View>
      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={2}>
          {wish.title}
        </Text>
        {price ? <Text style={styles.price}>{price}</Text> : null}
        <Text style={styles.sub} numberOfLines={1}>
          {priorityLabelShort[wish.priority]}
          {store ? ` · ${store}` : ''}
        </Text>
        {badge ? <Badge label={badge.label} tone={badge.tone} /> : null}
        {audience ? (
          <Text style={styles.audience} numberOfLines={1}>
            {audience.icon} Lo ve: {audience.label}
          </Text>
        ) : null}
      </View>
      <Icon name="chevron-forward" size={24} color={colors.text} />
    </Pressable>
  );
}

/** Fila de lista: portada cuadrada (o mosaico de fotos), título y nº de deseos. */
export function ListCard({ list, onPress }: { list: WishList; onPress: () => void }) {
  const vis = visibilityInfo[list.visibility];
  const images = list.coverImageUrl ? [list.coverImageUrl] : list.previewImages;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.panel }]}
      accessibilityRole="button"
      accessibilityLabel={list.title}
    >
      <View style={[styles.thumb, styles.mosaic]}>
        {images.length === 0 ? (
          <View style={[styles.image, styles.placeholder]}>
            <Icon name="gift-outline" size={34} color={colors.primary} />
          </View>
        ) : images.length === 1 ? (
          <Image source={images[0]} style={styles.image} contentFit="cover" />
        ) : (
          images.slice(0, 4).map((url) => <Image key={url} source={url} style={styles.mosaicTile} contentFit="cover" />)
        )}
      </View>
      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>
          {list.title}
        </Text>
        <Text style={styles.sub}>
          {list.occasion ? `${list.occasion} · ` : ''}
          {list.wishCount} {list.wishCount === 1 ? 'deseo' : 'deseos'}
        </Text>
        {list.isOwner ? <Badge label={`${vis.icon} ${vis.label}`} tone="light" /> : null}
      </View>
      <Icon name="chevron-forward" size={24} color={colors.text} />
    </Pressable>
  );
}

const THUMB = 104;

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    paddingVertical: space.sm,
    paddingRight: space.sm,
    backgroundColor: colors.card,
  },
  thumb: { width: THUMB, height: THUMB, overflow: 'hidden', backgroundColor: colors.primarySoft },
  image: { width: '100%', height: '100%' },
  placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  mosaic: { flexDirection: 'row', flexWrap: 'wrap' },
  mosaicTile: { width: '50%', height: '50%' },
  star: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 4, justifyContent: 'center' },
  title: { fontSize: 15, fontFamily: fonts.bold, color: colors.text, lineHeight: 19 },
  price: { fontSize: 14, fontFamily: fonts.semibold, color: colors.primary },
  sub: { fontSize: 12, fontFamily: fonts.regular, color: colors.muted, flexShrink: 1 },
  audience: { fontSize: 11, fontFamily: fonts.semibold, color: colors.text },
});
