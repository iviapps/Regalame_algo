import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradient, MAX_WIDTH, radius, shadow, space } from '@/theme';

const ICONS: Record<string, string> = { index: '🎁', lists: '📋', search: '🔎', profile: '👤' };

/** Barra de pestañas flotante en forma de píldora; la pestaña activa se marca con el degradado. */
function PillTabBar({ state, descriptors, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, space.md) }]}>
      <View style={styles.bar}>
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const { options } = descriptors[route.key];
          const label = typeof options.title === 'string' ? options.title : route.name;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              testID={`tab-${route.name}`}
              onPress={() => !focused && navigateToTab(route.key)}
              style={[styles.item, focused && styles.itemActive]}
            >
              {focused ? (
                <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.pill]} />
              ) : null}
              <Text style={[styles.icon, !focused && { opacity: 0.55 }]}>{ICONS[route.name] ?? '•'}</Text>
              {focused ? (
                <Text style={styles.label} numberOfLines={1}>
                  {label}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <PillTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
    >
      <Tabs.Screen name="index" options={{ title: 'Deseos' }} />
      <Tabs.Screen name="lists" options={{ title: 'Listas' }} />
      <Tabs.Screen name="search" options={{ title: 'Buscar' }} />
      <Tabs.Screen name="profile" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: space.lg },
  bar: {
    width: '100%',
    maxWidth: MAX_WIDTH - space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: radius.pill,
    padding: 6,
    ...shadow,
    shadowOpacity: 0.14,
    elevation: 8,
  },
  item: {
    height: 48,
    minWidth: 48,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
  },
  itemActive: { paddingHorizontal: space.lg },
  pill: { borderRadius: radius.pill },
  icon: { fontSize: 20 },
  label: { color: colors.white, fontWeight: '700', fontSize: 14 },
});
