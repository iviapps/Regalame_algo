import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { colors, space } from '@/theme';

const ICONS: Record<string, string> = { index: '🎁', lists: '📋', search: '🔎', profile: '👤' };

/** Barra de pestañas lila fija abajo, solo con iconos; la activa se marca con un círculo lima. */
function IconTabBar({ state, descriptors, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, space.sm) }]}>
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
            style={styles.item}
          >
            <View style={[styles.iconWrap, focused && styles.iconActive]}>
              <Text style={[styles.icon, !focused && { opacity: 0.8 }]}>{ICONS[route.name] ?? '•'}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <IconTabBar {...props} />}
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
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingTop: space.sm,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 52 },
  iconWrap: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  iconActive: { backgroundColor: colors.accent },
  icon: { fontSize: 22 },
});
