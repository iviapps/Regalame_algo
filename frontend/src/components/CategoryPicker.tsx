import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { CATEGORIES, categoryOf, type Category } from '@/lib/categories';
import { colors, fonts, radius, space } from '@/theme';
import { Text } from './Text';
import { Icon } from './Icon';
import { SearchBox } from './ui';

/** Las que más se usan: se enseñan sin buscar. El resto aparece al escribir o con «Ver todas». */
const POPULAR = ['tecnologia', 'ropa', 'zapatos', 'maquillaje', 'libros', 'hogar', 'videojuegos', 'joyas', 'deporte', 'experiencias', 'otros'];

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

function matches(c: Category, q: string) {
  return normalize(c.label).includes(q) || c.words.some((w) => w.includes(q));
}

/** Selector de categoría con buscador: escribe "zapa", "crema", "lego"… y sale la que toca. */
export function CategoryPicker({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  const [query, setQuery] = useState('');
  const [all, setAll] = useState(false);
  const q = normalize(query.trim());

  let shown: Category[];
  if (q) shown = CATEGORIES.filter((c) => matches(c, q));
  else if (all) shown = CATEGORIES;
  else {
    // La elegida siempre a la vista, y después las más habituales.
    const keys = [value, ...POPULAR.filter((k) => k !== value)];
    shown = keys.map((k) => categoryOf(k));
  }

  return (
    <View style={{ gap: space.sm }}>
      <SearchBox value={query} onChangeText={setQuery} placeholder="Busca: móvil, crema, zapatillas, lego…" autoCorrect={false} />
      <View style={styles.wrap}>
        {shown.map((c) => {
          const selected = value === c.key;
          return (
            <Pressable
              key={c.key}
              onPress={() => {
                onChange(c.key);
                setQuery('');
              }}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[styles.cat, selected && styles.catSelected]}
            >
              <Icon name={c.icon} size={16} color={selected ? colors.white : colors.primary} />
              <Text style={[styles.catText, selected && { color: colors.white }]}>{c.label}</Text>
            </Pressable>
          );
        })}
        {!q && !all ? (
          <Pressable onPress={() => setAll(true)} style={styles.more} accessibilityRole="button">
            <Text style={styles.moreText}>Ver todas ({CATEGORIES.length})</Text>
          </Pressable>
        ) : null}
      </View>
      {q && shown.length === 0 ? <Text style={styles.empty}>Ninguna categoría con «{query.trim()}». Prueba otra palabra o elige «Otros».</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  cat: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.primary },
  catSelected: { backgroundColor: colors.primary },
  catText: { fontSize: 12, fontFamily: fonts.medium, color: colors.primary },
  more: { paddingHorizontal: 12, paddingVertical: 7, justifyContent: 'center' },
  moreText: { fontSize: 12, fontFamily: fonts.semibold, color: colors.text, textDecorationLine: 'underline' },
  empty: { fontSize: 12, color: colors.muted },
});
