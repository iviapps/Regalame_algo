import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { colors, MAX_WIDTH, radius, shadow, space } from '@/theme';

/** Barra fija abajo al ver los deseos de otra persona: cuántos regalos tienes reservados. */
export function GiftsBar() {
  const insets = useSafeAreaInsets();
  const { data } = useQuery({
    queryKey: ['wishes', { reservedByMe: true, pageSize: 1 }],
    queryFn: () => api.wishes.search({ reservedByMe: true, pageSize: 1 }),
  });
  const count = data?.total ?? 0;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, space.md) }]}>
      <Pressable style={({ pressed }) => [styles.bar, pressed && { opacity: 0.9 }]} onPress={() => router.push('/gifts')} accessibilityRole="button">
        <View style={styles.icon}>
          <Text style={{ fontSize: 22 }}>🎁</Text>
          {count > 0 ? (
            <View style={styles.count}>
              <Text style={styles.countText}>{count}</Text>
            </View>
          ) : null}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{count > 0 ? `Vas a regalar ${count} ${count === 1 ? 'deseo' : 'deseos'}` : 'Lo que vas a regalar'}</Text>
          <Text style={styles.hint}>{count > 0 ? 'Toca para verlos · solo lo ves tú' : 'Aparecerá aquí cuando elijas un deseo'}</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>
    </View>
  );
}

/** Altura aproximada para dejar sitio al final de las listas. */
export const GIFTS_BAR_SPACE = 104;

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: space.lg },
  bar: {
    width: '100%',
    maxWidth: MAX_WIDTH - space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: space.md,
    ...shadow,
    shadowOpacity: 0.14,
    elevation: 8,
  },
  icon: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  count: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  countText: { color: colors.onAccent, fontSize: 11, fontWeight: '800' },
  title: { fontSize: 15, fontWeight: '700', color: colors.heading },
  hint: { fontSize: 12, color: 'rgba(255,255,255,0.8)' },
  chevron: { fontSize: 24, color: colors.white },
});
