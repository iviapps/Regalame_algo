import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { PublicUser } from '@/lib/types';
import { colors, font, radius, shadow, space } from '@/theme';
import { Avatar } from './ui';

/** Fila de persona: inicial, nombre y @usuario, con una acción opcional a la derecha. */
export function PersonRow({ user, action, onPress }: { user: PublicUser; action?: ReactNode; onPress?: () => void }) {
  const content = (
    <>
      <Avatar name={user.displayName} size={44} />
      <View style={{ flex: 1 }}>
        <Text style={styles.name} numberOfLines={1}>{user.displayName}</Text>
        <Text style={font.small} numberOfLines={1}>@{user.username}</Text>
      </View>
      {action}
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      {content}
    </Pressable>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return <Text style={[font.h2, styles.section]}>{children}</Text>;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    ...shadow,
  },
  name: { fontSize: 15, fontWeight: '700', color: colors.heading },
  section: { marginTop: space.lg, marginBottom: space.xs },
});
