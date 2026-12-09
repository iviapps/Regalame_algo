import { Pressable, StyleSheet, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, space } from '@/theme';
import { Icon, type IconName } from '@/components/Icon';
import { Text } from '@/components/Text';
import { useWide } from '@/components/ui';

const ICONS: Record<string, [IconName, IconName]> = {
  index: ['gift-outline', 'gift'],
  lists: ['list-outline', 'list'],
  search: ['people-outline', 'people'],
  profile: ['settings-outline', 'settings'],
};

/**
 * Móvil: barra blanca abajo, como en Lizt (iconos grises y el activo en rosa con una raya debajo).
 * PC: menú lateral blanco con el logo arriba, icono + nombre, y el activo resaltado en rosa.
 */
function AppTabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const wide = useWide();
  const items = state.routes.map((route, i) => {
    const focused = state.index === i;
    const { options } = descriptors[route.key];
    const label = typeof options.title === 'string' ? options.title : route.name;
    const icon = ICONS[route.name]?.[focused ? 1 : 0] ?? 'ellipse-outline';
    const color = focused ? colors.primary : colors.muted;
    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={label}
        testID={`tab-${route.name}`}
        onPress={() => !focused && navigateToTab(route.key)}
        style={(state) =>
          wide
            ? [styles.sideItem, focused && styles.sideItemActive, (state as { hovered?: boolean }).hovered && !focused && { backgroundColor: colors.panel }]
            : [styles.item, focused && styles.itemActive]
        }
      >
        <Icon name={icon} size={wide ? 22 : 25} color={color} />
        {wide ? <Text style={[styles.sideLabel, { color: focused ? colors.primary : colors.text }]}>{label}</Text> : null}
      </Pressable>
    );
  });

  if (wide) {
    return (
      <View style={[styles.side, { paddingTop: insets.top + space.xl }]}>
        <View style={styles.brand}>
          <View style={styles.logo}>
            <Icon name="gift" size={22} color={colors.white} />
          </View>
          <Text style={styles.brandText}>Make A Wish</Text>
        </View>
        {items}
      </View>
    );
  }
  return <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, space.sm) }]}>{items}</View>;
}

export default function TabsLayout() {
  const wide = useWide();
  return (
    <Tabs
      tabBar={(props) => <AppTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg }, tabBarPosition: wide ? 'left' : 'bottom' }}
    >
      <Tabs.Screen name="index" options={{ title: 'Mis deseos' }} />
      <Tabs.Screen name="lists" options={{ title: 'Mis listas' }} />
      <Tabs.Screen name="search" options={{ title: 'Amigos' }} />
      <Tabs.Screen name="profile" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'flex-start',
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.primarySoft,
    paddingTop: space.sm,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 48, borderBottomWidth: 2, borderBottomColor: 'transparent', marginHorizontal: space.lg },
  itemActive: { borderBottomColor: colors.primary },
  side: {
    width: 248,
    backgroundColor: colors.white,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: colors.border,
    paddingHorizontal: space.md,
    gap: 4,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, marginBottom: space.xl },
  logo: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  brandText: { fontSize: 18, fontFamily: fonts.bold, color: colors.text },
  sideItem: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, paddingHorizontal: space.md, borderRadius: 12 },
  sideItemActive: { backgroundColor: colors.primarySoft },
  sideLabel: { fontSize: 15, fontFamily: fonts.semibold },
});
