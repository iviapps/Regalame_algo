import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { colors, font, radius, shadow, space } from '@/theme';
import { formatPrice, priorityStars, visibilityInfo } from '@/lib/format';
import type { Wish, WishList } from '@/lib/types';

export function WishCard({ wish, onPress }: { wish: Wish; onPress: () => void }) {
  const cover = wish.images[0]?.url;
  const price = formatPrice(wish.price, wish.currency);
  const store = wish.links[0]?.store;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.wish, pressed && { opacity: 0.9 }]} accessibilityRole="button">
      {cover ? (
        <Image source={cover} style={styles.wishImage} contentFit="cover" transition={150} />
      ) : (
        <View style={[styles.wishImage, styles.placeholder]}>
          <Text style={{ fontSize: 28 }}>🎁</Text>
        </View>
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.wishTitle} numberOfLines={2}>
          {wish.title}
        </Text>
        <Text style={styles.stars}>{priorityStars[wish.priority]}</Text>
        <View style={styles.row}>
          {price ? <Text style={styles.price}>{price}</Text> : null}
          {store ? (
            <Text style={font.small} numberOfLines={1}>
              · {store}
            </Text>
          ) : null}
        </View>
        {wish.status !== 'Wished' ? (
          <Text style={styles.badge}>{wish.status === 'Received' ? '✓ Recibido' : 'Archivado'}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export function ListCard({ list, onPress }: { list: WishList; onPress: () => void }) {
  const vis = visibilityInfo[list.visibility];
  const images = list.coverImageUrl ? [list.coverImageUrl] : list.previewImages;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.list, pressed && { opacity: 0.9 }]} accessibilityRole="button">
      <View style={styles.mosaic}>
        {images.length === 0 ? (
          <View style={[styles.mosaicFull, styles.placeholder]}>
            <Text style={{ fontSize: 36 }}>{list.occasion?.toLowerCase().includes('navidad') ? '🎄' : '🎁'}</Text>
          </View>
        ) : images.length === 1 ? (
          <Image source={images[0]} style={styles.mosaicFull} contentFit="cover" />
        ) : (
          images.slice(0, 4).map((url) => <Image key={url} source={url} style={styles.mosaicTile} contentFit="cover" />)
        )}
      </View>
      <View style={{ padding: space.md, gap: 2 }}>
        <Text style={styles.wishTitle} numberOfLines={1}>
          {list.title}
        </Text>
        <Text style={font.small}>
          {vis.icon} {vis.label} · {list.wishCount} {list.wishCount === 1 ? 'deseo' : 'deseos'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wish: {
    flexDirection: 'row',
    gap: space.md,
    padding: space.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    marginBottom: space.md,
    ...shadow,
  },
  wishImage: { width: 84, height: 84, borderRadius: radius.md },
  placeholder: { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  wishTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  stars: { color: colors.gold, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexWrap: 'wrap' },
  price: { fontSize: 16, fontWeight: '700', color: colors.primary },
  badge: { fontSize: 12, color: colors.success, fontWeight: '600' },
  list: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, overflow: 'hidden', ...shadow },
  mosaic: { aspectRatio: 1.3, flexDirection: 'row', flexWrap: 'wrap', backgroundColor: colors.primarySoft },
  mosaicFull: { width: '100%', height: '100%' },
  mosaicTile: { width: '50%', height: '50%' },
});
