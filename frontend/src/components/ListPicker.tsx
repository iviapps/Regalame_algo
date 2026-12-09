import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { visibilityInfo, wishAudience } from '@/lib/format';
import type { ListVisibility } from '@/lib/types';
import { colors, fonts, radius, space } from '@/theme';
import { Text } from './Text';
import { Icon } from './Icon';
import { Button, Chip, ErrorText, Field } from './ui';

const QUICK: ListVisibility[] = ['Private', 'Friends', 'Public'];

/**
 * Elige en qué listas va un deseo (eso decide quién lo ve) y, si no tienes la lista que buscas,
 * créala aquí mismo sin salir del formulario.
 */
export function ListPicker({ selected, onChange }: { selected: string[]; onChange: (ids: string[]) => void }) {
  const queryClient = useQueryClient();
  const { data: myLists = [] } = useQuery({ queryKey: ['lists', 'mine'], queryFn: api.lists.mine });
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [visibility, setVisibility] = useState<ListVisibility>('Friends');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const list = await api.lists.create({ title: name.trim(), visibility });
      await queryClient.invalidateQueries({ queryKey: ['lists'] });
      onChange([...selected, list.id]);
      setCreating(false);
      setName('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const audience = wishAudience(selected, myLists);

  return (
    <View style={{ gap: space.sm }}>
      {myLists.map((l) => {
        const on = selected.includes(l.id);
        const info = visibilityInfo[l.visibility];
        return (
          <Pressable
            key={l.id}
            onPress={() => toggle(l.id)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            style={[styles.row, on && styles.rowOn]}
          >
            <View style={[styles.check, on && styles.checkOn]}>{on ? <Icon name="checkmark" size={14} color={colors.white} /> : null}</View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{l.title}</Text>
              <Text style={styles.help}>
                {info.icon} {info.label} · {info.help}
              </Text>
            </View>
          </Pressable>
        );
      })}

      {creating ? (
        <View style={styles.newBox}>
          <Field label="Nombre de la lista nueva" value={name} onChangeText={setName} placeholder="Ej: Cumpleaños 2027" autoFocus />
          <Text style={styles.title}>¿Quién podrá verla?</Text>
          <View style={styles.wrap}>
            {QUICK.map((v) => (
              <Chip key={v} label={`${visibilityInfo[v].icon} ${visibilityInfo[v].label}`} selected={visibility === v} onPress={() => setVisibility(v)} />
            ))}
          </View>
          <Text style={styles.help}>{visibilityInfo[visibility].help} Podrás cambiarlo cuando quieras.</Text>
          <ErrorText message={error} />
          <View style={styles.wrap}>
            <Button title="Crear y añadir" size="sm" onPress={create} loading={busy} disabled={!name.trim()} />
            <Button title="Cancelar" size="sm" variant="ghost" onPress={() => setCreating(false)} />
          </View>
        </View>
      ) : (
        <Button title="+ Nueva lista" variant="secondary" size="sm" onPress={() => setCreating(true)} style={{ alignSelf: 'flex-start' }} />
      )}

      <View style={styles.summary}>
        <Text style={styles.summaryTitle}>
          {audience.icon} Lo verá: {audience.label}
        </Text>
        <Text style={styles.help}>{audience.help}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  check: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  title: { fontSize: 14, fontFamily: fonts.bold, color: colors.text },
  help: { fontSize: 12, fontFamily: fonts.regular, color: colors.muted },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  newBox: { gap: space.sm, padding: space.md, borderRadius: radius.md, backgroundColor: colors.panel },
  summary: { backgroundColor: colors.panel, borderRadius: radius.md, padding: space.md, gap: 4 },
  summaryTitle: { fontSize: 14, fontFamily: fonts.bold, color: colors.text },
});
