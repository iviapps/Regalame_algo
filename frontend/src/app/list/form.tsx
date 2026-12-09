import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { confirm } from '@/lib/confirm';
import { esDateToIso, isoToEsDate, maskEsDate, visibilityInfo } from '@/lib/format';
import type { ListVisibility } from '@/lib/types';
import { Button, Chip, ErrorText, Field, Loading, Page } from '@/components/ui';
import { colors, font, radius, space } from '@/theme';

const OCCASIONS = ['Navidad', 'Cumpleaños', 'Reyes', 'Aniversario', 'Boda'];

export default function ListFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = !!id;
  const queryClient = useQueryClient();
  const { data: existing, isPending } = useQuery({ queryKey: ['lists', id], queryFn: () => api.lists.get(id!), enabled: editing });

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [occasion, setOccasion] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [visibility, setVisibility] = useState<ListVisibility>('Private');
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Al llegar la lista a editar, se copia una vez al formulario (ajuste de estado durante el render).
  const [loadedId, setLoadedId] = useState<string | null>(null);
  if (existing && loadedId !== existing.id) {
    setLoadedId(existing.id);
    setTitle(existing.title);
    setDescription(existing.description ?? '');
    setOccasion(existing.occasion ?? '');
    setEventDate(isoToEsDate(existing.eventDate));
    setVisibility(existing.visibility);
  }

  if (editing && isPending) return <Loading />;

  const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: ['lists'] }), queryClient.invalidateQueries({ queryKey: ['wishes'] })]);

  const save = async () => {
    const isoDate = eventDate.trim() ? esDateToIso(eventDate) : null;
    if (eventDate.trim() && !isoDate) {
      setErrors({ eventDate: ['Escribe la fecha como día-mes-año, por ejemplo 24-12-2026.'] });
      return;
    }
    setBusy(true);
    setError(null);
    setErrors({});
    const body = { title, description: description || null, occasion: occasion || null, eventDate: isoDate, visibility };
    try {
      const saved = editing ? await api.lists.update(id!, body) : await api.lists.create(body);
      await refresh();
      if (editing) router.back();
      else router.replace(`/list/${saved.id}`);
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fieldErrors).length) setErrors(e.fieldErrors);
      else setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!(await confirm('¿Borrar esta lista?', 'Tus deseos no se borran: siguen en «Mis deseos» y en tus otras listas.'))) return;
    try {
      await api.lists.remove(id!);
      await refresh();
      router.dismissTo('/lists');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Page>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <ErrorText message={error} />
        <Field label="Nombre de la lista" value={title} onChangeText={setTitle} error={errors.title?.[0]} placeholder="Ej: Navidad 2026" testID="list-title" />

        <Text style={styles.label}>Ocasión</Text>
        <View style={styles.wrap}>
          {OCCASIONS.map((o) => (
            <Chip key={o} label={o} selected={occasion === o} onPress={() => setOccasion(occasion === o ? '' : o)} />
          ))}
        </View>

        <Field
          label="Fecha del evento"
          value={eventDate}
          onChangeText={(t) => setEventDate(maskEsDate(t))}
          error={errors.eventDate?.[0]}
          placeholder="DD-MM-AAAA"
          keyboardType="number-pad"
          maxLength={10}
          hint="Opcional. Día-mes-año, por ejemplo 24-12-2026."
        />
        <Field label="Descripción" value={description} onChangeText={setDescription} error={errors.description?.[0]} multiline placeholder="Algo que quieras contar a quien la vea" />

        <Text style={styles.label}>¿Quién puede verla?</Text>
        {(Object.keys(visibilityInfo) as ListVisibility[]).map((v) => {
          const info = visibilityInfo[v];
          const selected = visibility === v;
          return (
            <Pressable
              key={v}
              onPress={() => setVisibility(v)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[styles.option, selected && styles.optionSelected]}
            >
              <Text style={{ fontSize: 22 }}>{info.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.optionTitle}>{info.label}</Text>
                <Text style={styles.optionHelp}>{info.help}</Text>
              </View>
              <View style={[styles.radio, selected && styles.radioOn]} />
            </Pressable>
          );
        })}

        {visibility === 'Custom' ? (
          editing ? (
            <Button
              title="Elegir personas y círculos"
              variant="secondary"
              onPress={() => router.push(`/list/access/${id}`)}
              style={{ marginTop: space.md }}
            />
          ) : (
            <Text style={font.small}>Guarda la lista y después elige a quién permitir o bloquear.</Text>
          )
        ) : null}

        <Button title={editing ? 'Guardar cambios' : 'Crear lista'} onPress={save} loading={busy} disabled={!title.trim()} style={{ marginTop: space.xl }} testID="list-save" />
        {editing ? <Button title="Borrar lista" variant="danger" onPress={remove} style={{ marginTop: space.md }} /> : null}
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.xl, paddingBottom: space.xxl * 2 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: space.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.lg },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.panel,
    marginBottom: space.sm,
  },
  optionSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  optionTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  optionHelp: { fontSize: 13, color: colors.muted },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.border },
  radioOn: { borderColor: colors.primary, backgroundColor: colors.primary },
});
