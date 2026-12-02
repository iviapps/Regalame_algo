import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { PublicUser } from '@/lib/types';
import { colors, font, radius, space } from '@/theme';

/** Fila de persona: inicial, nombre y @usuario, con una acción opcional a la derecha. */
export function PersonRow({ user, action, onPress }: { user: PublicUser; action?: ReactNode; onPress?: () => void }) {
  const content = (
    <>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{user.displayName.charAt(0).toUpperCase()}</Text>
      </View>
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
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 16, fontWeight: '800', color: colors.primary },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  section: { marginTop: space.lg, marginBottom: space.xs },
});
