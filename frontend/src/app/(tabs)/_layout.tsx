import { Pressable, StyleSheet, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { colors, space } from '@/theme';
import { Icon, type IconName } from '@/components/Icon';

const ICONS: Record<string, [IconName, IconName]> = {
  index: ['home-outline', 'home'],
  lists: ['document-text-outline', 'document-text'],
  search: ['search-outline', 'search'],
  profile: ['person-outline', 'person'],
};

/** Barra de pestañas rosa fija abajo, solo con iconos de línea; la activa va rellena en rosa suave. */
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
            <Icon name={ICONS[route.name]?.[focused ? 1 : 0] ?? 'ellipse-outline'} size={24} color={focused ? colors.accent : colors.white} />
            {focused ? <View style={styles.dot} /> : null}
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
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 48, gap: 4 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.accent },
});
