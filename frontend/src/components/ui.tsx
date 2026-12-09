import { useState, type ComponentProps, type ReactNode } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, TextInput, useWindowDimensions, View, type TextInputProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, fonts, radius, space, MAX_WIDTH, WIDE } from '@/theme';
import { Text } from './Text';
import { EMOJI_ICON, Icon, type IconName } from './Icon';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

/** Botón en píldora, como en Lizt: relleno en rosa o con borde rosa. */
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
        { backgroundColor: v.bg, borderColor: v.border },
        disabled && { opacity: 0.45 },
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <Text style={[styles.buttonText, small && styles.buttonTextSmall, { color: v.fg }]} numberOfLines={1}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const buttonVariants: Record<Variant, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.accent, fg: colors.onAccent, border: colors.accent },
  secondary: { bg: 'transparent', fg: colors.primary, border: colors.primary },
  ghost: { bg: 'transparent', fg: colors.accent, border: 'transparent' },
  danger: { bg: 'transparent', fg: colors.danger, border: colors.danger },
};

/** Campo con etiqueta en negrita encima y borde gris claro, como en Lizt. */
export function Field({ label, error, hint, style, onFocus, onBlur, ...props }: TextInputProps & { label: string; error?: string; hint?: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.cardMuted}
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

/** Buscador gris claro en píldora con lupa. */
export function SearchBox({ inputRef, ...props }: TextInputProps & { inputRef?: ComponentProps<typeof TextInput>['ref'] }) {
  return (
    <View style={styles.searchBox}>
      <Icon name="search-outline" size={18} color={colors.cardMuted} />
      <TextInput ref={inputRef} placeholderTextColor={colors.cardMuted} style={styles.searchInput} {...props} />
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

/** Etiqueta pequeña en píldora ("Disponible", "Reservado"…). */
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
  light: { bg: colors.primarySoft, fg: colors.primaryDark },
  primary: { bg: colors.primary, fg: colors.white },
  dark: { bg: 'rgba(36,36,36,0.78)', fg: colors.white },
  gold: { bg: colors.primary, fg: colors.white },
  success: { bg: colors.successSoft, fg: colors.success },
};

/** Inicial del nombre en un círculo (no hay fotos de perfil). */
export function Avatar({ name, size = 44, inverted }: { name: string; size?: number; inverted?: boolean }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }, inverted && { backgroundColor: colors.white }]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.42 }, inverted && { color: colors.primary }]}>{name.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

/** true en pantallas anchas (PC/tablet en horizontal): menú lateral y rejillas de 2–3 columnas. */
export function useWide() {
  return useWindowDimensions().width >= WIDE;
}

/**
 * Contenedor de pantalla. La cabecera (si hay) ocupa todo el ancho; el contenido se centra
 * con un ancho máximo para que en PC no quede estirado.
 */
export function Page({ children, style, header }: { children: ReactNode; style?: ViewStyle; header?: ReactNode }) {
  return (
    <View style={styles.pageOuter}>
      {header}
      <View style={[styles.page, style]}>{children}</View>
    </View>
  );
}

/** Barra superior de color con el título en blanco (la "AppBar" de Lizt) y acciones a la derecha. */
export function ScreenHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const wide = useWide();
  return (
    <View style={[styles.appBar, { paddingTop: insets.top + (wide ? space.xl : space.lg) }]}>
      <View style={styles.appBarInner}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.appBarTitle, wide && { fontSize: 24 }]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? <Text style={styles.appBarSubtitle}>{subtitle}</Text> : null}
        </View>
        {right}
      </View>
    </View>
  );
}

/** Icono blanco para la barra superior (buscar, favoritos, perfil). */
export function HeaderIcon({ name, onPress, label }: { name: IconName; onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} accessibilityRole="button" hitSlop={8} style={({ pressed }) => [styles.headerIcon, pressed && { opacity: 0.6 }]}>
      <Icon name={name} size={22} color={colors.white} />
    </Pressable>
  );
}

/** Icono rosa dentro de un círculo rosa claro: ilustración de pantallas vacías y avisos. */
export function Illustration({ emoji, size = 112, onColor }: { emoji: string; size?: number; onColor?: boolean }) {
  const icon = EMOJI_ICON[emoji];
  return (
    <View style={[styles.illustration, { width: size, height: size, borderRadius: size / 2 }, onColor && { backgroundColor: colors.white }]}>
      {icon ? (
        <Icon name={icon} size={size * 0.46} color={colors.primary} />
      ) : (
        <Text style={{ fontSize: size * 0.44 }}>{emoji}</Text>
      )}
    </View>
  );
}

export function Empty({ emoji, title, text, action }: { emoji: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Illustration emoji={emoji} size={88} />
      <Text style={[font.h2, { textAlign: 'center' }]}>{title}</Text>
      {text ? <Text style={[font.small, { textAlign: 'center', maxWidth: 300 }]}>{text}</Text> : null}
      {action}
    </View>
  );
}

/** Aviso en hoja inferior blanca (deseo reservado, ya no disponible…). */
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
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose} accessibilityLabel="Cerrar">
        <Pressable style={[styles.dialog, { paddingBottom: insets.bottom + space.xl }]} onPress={() => {}}>
          <Illustration emoji={emoji} size={72} />
          <Text style={[font.title, { textAlign: 'center' }]}>{title}</Text>
          {text ? <Text style={[font.body, { textAlign: 'center' }]}>{text}</Text> : null}
          <View style={{ alignSelf: 'stretch', gap: space.sm, marginTop: space.sm }}>{children}</View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Fila de ajustes: icono rosa en círculo claro, texto y flecha, separadas por una línea fina. */
export function MenuRow({
  emoji,
  icon,
  label,
  hint,
  onPress,
  danger,
  testID,
}: {
  emoji?: string;
  icon?: IconName;
  label: string;
  hint?: string;
  onPress: () => void;
  danger?: boolean;
  testID?: string;
}) {
  const name = icon ?? (emoji ? EMOJI_ICON[emoji] : undefined) ?? 'ellipse-outline';
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.menuRow, pressed && { opacity: 0.7 }]}>
      <View style={styles.menuIcon}>
        <Icon name={name} size={20} color={danger ? colors.danger : colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuLabel, danger && { color: colors.danger }]}>{label}</Text>
        {hint ? <Text style={font.small}>{hint}</Text> : null}
      </View>
      {danger ? null : <Icon name="chevron-forward" size={20} color={colors.text} />}
    </Pressable>
  );
}

/** Agrupa filas de menú. */
export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ErrorText({ message }: { message?: string | null }) {
  if (!message) return null;
  return <Text style={[styles.error, styles.errorBox]}>{message}</Text>;
}

export function Loading() {
  return (
    <View style={[styles.empty, { backgroundColor: colors.bg }]}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );
}

export function Fab({
  onPress,
  testID,
  ref,
  bottom = space.xl,
}: {
  onPress: () => void;
  label?: string;
  testID?: string;
  ref?: ComponentProps<typeof Pressable>['ref'];
  /** Distancia al borde inferior. */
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
      <Icon name="add" size={30} color={colors.onAccent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSmall: { minHeight: 34, paddingHorizontal: space.lg },
  buttonText: { fontSize: 15, fontFamily: fonts.semibold },
  buttonTextSmall: { fontSize: 13 },
  field: { gap: 8, marginBottom: space.md },
  fieldLabel: { fontSize: 14, fontFamily: fonts.bold, color: colors.text },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: space.xl,
    paddingVertical: space.sm,
    fontSize: 15,
    fontFamily: fonts.medium,
    color: colors.text,
  },
  inputFocused: { borderColor: colors.primary },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.input,
    paddingHorizontal: space.lg,
  },
  searchInput: { flex: 1, height: '100%', fontSize: 14, fontFamily: fonts.medium, color: colors.text },
  error: { color: colors.danger, fontSize: 13 },
  errorBox: { backgroundColor: colors.dangerSoft, padding: space.md, borderRadius: radius.md, marginBottom: space.md, overflow: 'hidden' },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, fontFamily: fonts.medium, color: colors.primary },
  chipTextSelected: { color: colors.white, fontFamily: fonts.semibold },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: radius.pill, alignSelf: 'flex-start' },
  badgeText: { fontSize: 10, fontFamily: fonts.semibold },
  avatar: { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.bold, color: colors.white },
  pageOuter: { flex: 1, backgroundColor: colors.bg },
  page: { flex: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  appBar: { backgroundColor: colors.primary, paddingBottom: space.md, paddingHorizontal: space.xl },
  appBarInner: { flexDirection: 'row', alignItems: 'center', gap: space.md, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  appBarTitle: { fontSize: 20, fontFamily: fonts.medium, color: colors.white },
  appBarSubtitle: { fontSize: 12, fontFamily: fonts.regular, color: 'rgba(255,255,255,0.85)' },
  headerIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  illustration: { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xxl, gap: space.md },
  overlay: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'flex-end' },
  dialog: {
    width: '100%',
    maxWidth: 560,
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: space.xl,
    alignItems: 'center',
    gap: space.md,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  menuIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { fontSize: 15, fontFamily: fonts.semibold, color: colors.text },
  card: { gap: 0 },
  fab: {
    position: 'absolute',
    right: space.xl,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
});
