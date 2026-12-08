import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, glow, gradient, radius, shadow, space, MAX_WIDTH } from '@/theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

/** Botón en píldora. El principal lleva degradado y sombra rosada; el secundario, borde. */
export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading,
  disabled,
  style,
  testID,
}: {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: 'md' | 'sm';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  testID?: string;
}) {
  const v = buttonVariants[variant];
  const small = size === 'sm';
  const label = loading ? (
    <ActivityIndicator color={v.fg} />
  ) : (
    <Text style={[styles.buttonText, small && styles.buttonTextSmall, { color: v.fg }]} numberOfLines={1}>
      {title}
    </Text>
  );
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        variant === 'primary' ? glow : { backgroundColor: v.bg, borderColor: v.border, borderWidth: 1.5 },
        disabled && { opacity: 0.45 },
        pressed && { transform: [{ scale: 0.98 }], opacity: 0.92 },
        style,
      ]}
    >
      {variant === 'primary' ? (
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.gradientFill]} />
      ) : null}
      {label}
    </Pressable>
  );
}

const buttonVariants: Record<Variant, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.primary, fg: colors.white, border: colors.primary },
  secondary: { bg: colors.card, fg: colors.primary, border: colors.primary },
  ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
  danger: { bg: colors.card, fg: colors.danger, border: colors.danger },
};

export function Field({ label, error, hint, style, onFocus, onBlur, ...props }: TextInputProps & { label: string; error?: string; hint?: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={font.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          focused && styles.inputFocused,
          props.multiline && { minHeight: 96, textAlignVertical: 'top', paddingTop: space.md },
          error && { borderColor: colors.danger },
          style,
        ]}
        {...props}
      />
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={font.small}>{hint}</Text> : null}
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && { opacity: 0.8 }]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

type BadgeTone = 'light' | 'primary' | 'dark' | 'gold' | 'success';

/** Etiqueta pequeña en píldora, p. ej. sobre la foto de un deseo ("Disponible", "Reservado"). */
export function Badge({ label, tone = 'light' }: { label: string; tone?: BadgeTone }) {
  const t = badgeTones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      <Text style={[styles.badgeText, { color: t.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const badgeTones: Record<BadgeTone, { bg: string; fg: string }> = {
  light: { bg: 'rgba(255,255,255,0.94)', fg: colors.primary },
  primary: { bg: colors.primary, fg: colors.white },
  dark: { bg: 'rgba(43,27,31,0.72)', fg: colors.white },
  gold: { bg: colors.goldSoft, fg: colors.gold },
  success: { bg: colors.successSoft, fg: colors.success },
};

/** Inicial del nombre en un círculo (no hay fotos de perfil). */
export function Avatar({ name, size = 44, inverted }: { name: string; size?: number; inverted?: boolean }) {
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2 },
        inverted && { backgroundColor: 'rgba(255,255,255,0.22)', borderColor: 'rgba(255,255,255,0.5)' },
      ]}
    >
      <Text style={[styles.avatarText, { fontSize: size * 0.42 }, inverted && { color: colors.white }]}>
        {name.charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}

/** Contenedor de pantalla: centrado y con ancho máximo en PC, a pantalla completa en móvil. */
export function Page({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return (
    <View style={styles.pageOuter}>
      <View style={[styles.page, style]}>{children}</View>
    </View>
  );
}

/** Cabecera grande de las pestañas: título, subtítulo y un elemento opcional a la derecha. */
export function ScreenHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screenHeader, { paddingTop: insets.top + space.lg }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={font.display} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? <Text style={font.small}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

/** Emoji grande dentro de un círculo con halo: ilustración de las pantallas vacías y de estado. */
export function Illustration({ emoji, size = 112 }: { emoji: string; size?: number }) {
  return (
    <View style={[styles.halo, { width: size + 36, height: size + 36, borderRadius: (size + 36) / 2 }]}>
      <View style={[styles.illustration, { width: size, height: size, borderRadius: size / 2 }]}>
        <Text style={{ fontSize: size * 0.48 }}>{emoji}</Text>
      </View>
    </View>
  );
}

export function Empty({ emoji, title, text, action }: { emoji: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Illustration emoji={emoji} size={96} />
      <Text style={[font.h2, { textAlign: 'center' }]}>{title}</Text>
      {text ? <Text style={[font.small, { textAlign: 'center', maxWidth: 300 }]}>{text}</Text> : null}
      {action}
    </View>
  );
}

/** Aviso centrado sobre la pantalla (deseo reservado, ya no disponible…). */
export function Dialog({
  visible,
  emoji,
  title,
  text,
  onClose,
  children,
}: {
  visible: boolean;
  emoji: string;
  title: string;
  text?: string;
  onClose: () => void;
  children?: ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose} accessibilityLabel="Cerrar">
        <Pressable style={styles.dialog} onPress={() => {}}>
          <Illustration emoji={emoji} size={84} />
          <Text style={[font.title, { textAlign: 'center' }]}>{title}</Text>
          {text ? <Text style={[font.body, { textAlign: 'center', color: colors.muted }]}>{text}</Text> : null}
          <View style={{ alignSelf: 'stretch', gap: space.sm, marginTop: space.sm }}>{children}</View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Fila de menú: icono en un cuadrado suave, texto y flecha. */
export function MenuRow({
  emoji,
  label,
  hint,
  onPress,
  danger,
  testID,
}: {
  emoji: string;
  label: string;
  hint?: string;
  onPress: () => void;
  danger?: boolean;
  testID?: string;
}) {
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: colors.surface }]}>
      <View style={[styles.menuIcon, danger && { backgroundColor: colors.dangerSoft }]}>
        <Text style={{ fontSize: 18 }}>{emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuLabel, danger && { color: colors.danger }]}>{label}</Text>
        {hint ? <Text style={font.small}>{hint}</Text> : null}
      </View>
      {danger ? null : <Text style={styles.chevron}>›</Text>}
    </Pressable>
  );
}

/** Bloque blanco redondeado que agrupa contenido (p. ej. filas de menú). */
export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ErrorText({ message }: { message?: string | null }) {
  if (!message) return null;
  return <Text style={[styles.error, styles.errorBox]}>{message}</Text>;
}

export function Loading() {
  return (
    <View style={styles.empty}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );
}

export function Fab({
  onPress,
  label = '+',
  testID,
  ref,
  bottom = space.xl,
}: {
  onPress: () => void;
  label?: string;
  testID?: string;
  ref?: ComponentProps<typeof Pressable>['ref'];
  /** Distancia al borde inferior (más alta en pantallas con la barra de pestañas flotante). */
  bottom?: number;
}) {
  return (
    <Pressable
      ref={ref}
      testID={testID}
      accessibilityLabel="Añadir"
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.fab, { bottom }, pressed && { transform: [{ scale: 0.95 }] }]}
    >
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 30 }]} />
      <Text style={styles.fabText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  buttonSmall: { minHeight: 38, paddingHorizontal: space.lg },
  gradientFill: { borderRadius: radius.pill },
  buttonText: { fontSize: 16, fontWeight: '700', letterSpacing: 0.2 },
  buttonTextSmall: { fontSize: 14 },
  field: { gap: 6, marginBottom: space.md },
  input: {
    minHeight: 52,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    fontSize: 16,
    color: colors.text,
  },
  inputFocused: { borderColor: colors.primary, backgroundColor: colors.card },
  error: { color: colors.danger, fontSize: 13 },
  errorBox: { backgroundColor: colors.dangerSoft, padding: space.md, borderRadius: radius.md, marginBottom: space.md, overflow: 'hidden' },
  chip: {
    paddingHorizontal: space.lg,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, color: colors.text, fontWeight: '500' },
  chipTextSelected: { color: colors.white, fontWeight: '700' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.2 },
  avatar: {
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
  avatarText: { fontWeight: '800', color: colors.primary },
  pageOuter: { flex: 1, backgroundColor: colors.bg, alignItems: 'center' },
  page: { flex: 1, width: '100%', maxWidth: MAX_WIDTH },
  screenHeader: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingBottom: space.lg },
  halo: { backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  illustration: { backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', ...shadow },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xxl, gap: space.md },
  overlay: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  dialog: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: space.xl,
    alignItems: 'center',
    gap: space.md,
    ...shadow,
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: 14 },
  menuIcon: { width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { fontSize: 16, fontWeight: '600', color: colors.text },
  chevron: { fontSize: 24, color: colors.muted, marginTop: -2 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, overflow: 'hidden', ...shadow },
  fab: {
    position: 'absolute',
    right: space.xl,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    ...glow,
  },
  fabText: { color: colors.white, fontSize: 32, lineHeight: 34, fontWeight: '400' },
});
