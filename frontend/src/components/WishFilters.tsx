import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius, space } from '@/theme';
import { parsePrice } from '@/lib/format';
import type { WishPriority, WishQuery, WishSort } from '@/lib/types';
import { Chip } from './ui';

const SORTS: { value: WishSort; label: string }[] = [
  { value: 'newest', label: 'Recientes' },
  { value: 'priority', label: '★ Prioridad' },
  { value: 'price_asc', label: 'Precio ↑' },
  { value: 'price_desc', label: 'Precio ↓' },
  { value: 'title', label: 'A-Z' },
];

const PRIORITIES: { value: WishPriority; label: string }[] = [
  { value: 'High', label: '★★★' },
  { value: 'Medium', label: '★★' },
  { value: 'Low', label: '★' },
];

export type Filters = Omit<WishQuery, 'page' | 'pageSize' | 'listId'>;

/**
 * Buscador + filtros combinables (texto, orden, prioridad, rango de precio, etiquetas).
 * Sirve igual para "Mis deseos" y para la lista de otra persona.
 */
export function WishFilters({
  value,
  onChange,
  tags = [],
  manualSort,
}: {
  value: Filters;
  onChange: (f: Filters) => void;
  tags?: string[];
  /** Muestra la opción "Mi orden" (dentro de una lista). */
  manualSort?: boolean;
}) {
  const [text, setText] = useState(value.q ?? '');
  const [showPrice, setShowPrice] = useState(value.minPrice != null || value.maxPrice != null);
  const [min, setMin] = useState(value.minPrice?.toString() ?? '');
  const [max, setMax] = useState(value.maxPrice?.toString() ?? '');

  // Búsqueda con pequeño retardo para no lanzar una petición por tecla.
  useEffect(() => {
    const t = setTimeout(() => {
      if ((value.q ?? '') !== text) onChange({ ...value, q: text || undefined });
    }, 300);
    return () => clearTimeout(t);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  const applyPrice = () =>
    onChange({ ...value, minPrice: parsePrice(min) ?? undefined, maxPrice: parsePrice(max) ?? undefined });

  const selectedTags = value.tags?.split(',').filter(Boolean) ?? [];
  const toggleTag = (tag: string) => {
    const next = selectedTags.includes(tag) ? selectedTags.filter((t) => t !== tag) : [...selectedTags, tag];
    onChange({ ...value, tags: next.length ? next.join(',') : undefined });
  };

  const sorts = manualSort ? [{ value: 'manual' as WishSort, label: 'Mi orden' }, ...SORTS] : SORTS;
  const currentSort = value.sort ?? (manualSort ? 'manual' : 'newest');
  const priceActive = value.minPrice != null || value.maxPrice != null;

  return (
    <View style={{ gap: space.sm, marginBottom: space.md }}>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="🔍  Buscar deseos…"
        placeholderTextColor={colors.muted}
        style={styles.search}
        returnKeyType="search"
        accessibilityLabel="Buscar deseos"
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {sorts.map((s) => (
          <Chip key={s.value} label={s.label} selected={currentSort === s.value} onPress={() => onChange({ ...value, sort: s.value })} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {PRIORITIES.map((p) => (
          <Chip
            key={p.value}
            label={p.label}
            selected={value.priority === p.value}
            onPress={() => onChange({ ...value, priority: value.priority === p.value ? undefined : p.value })}
          />
        ))}
        <Chip label={priceActive ? `€ ${value.minPrice ?? 0}–${value.maxPrice ?? '∞'}` : '€ Precio'} selected={priceActive || showPrice} onPress={() => setShowPrice((s) => !s)} />
        {tags.map((t) => (
          <Chip key={t} label={`#${t}`} selected={selectedTags.includes(t)} onPress={() => toggleTag(t)} />
        ))}
      </ScrollView>
      {showPrice ? (
        <View style={styles.priceRow}>
          <TextInput value={min} onChangeText={setMin} onBlur={applyPrice} onSubmitEditing={applyPrice} placeholder="Mín €" keyboardType="decimal-pad" style={[styles.search, styles.priceInput]} placeholderTextColor={colors.muted} />
          <Text style={{ color: colors.muted }}>—</Text>
          <TextInput value={max} onChangeText={setMax} onBlur={applyPrice} onSubmitEditing={applyPrice} placeholder="Máx €" keyboardType="decimal-pad" style={[styles.search, styles.priceInput]} placeholderTextColor={colors.muted} />
          {priceActive ? (
            <Chip
              label="✕"
              onPress={() => {
                setMin('');
                setMax('');
                onChange({ ...value, minPrice: undefined, maxPrice: undefined });
              }}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  search: {
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.lg,
    fontSize: 15,
    color: colors.text,
  },
  row: { gap: space.sm, paddingRight: space.lg },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  priceInput: { flex: 1 },
});
