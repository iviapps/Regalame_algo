import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import type { PublicUser } from '@/lib/types';
import { colors, font, fonts, space } from '@/theme';
import { Avatar } from './ui';

/** Fila de persona: inicial, nombre y @usuario, con una acción opcional a la derecha. */
export function PersonRow({ user, action, onPress }: { user: PublicUser; action?: ReactNode; onPress?: () => void }) {
  const content = (
    <>
      <Avatar name={user.displayName} size={44} />
      <View style={{ flex: 1 }}>
        <Text style={styles.name} numberOfLines={1}>{user.displayName}</Text>
        <Text style={styles.handle} numberOfLines={1}>@{user.username}</Text>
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
    backgroundColor: colors.card,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  name: { fontSize: 15, fontFamily: fonts.semibold, color: colors.cardText },
  handle: { fontSize: 12, fontFamily: fonts.regular, color: colors.cardMuted },
  section: { marginTop: space.lg, marginBottom: space.xs },
});
