import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '@/components/Text';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { api, ApiError } from '@/lib/api';
import { parsePrice, priorityLabel, visibilityInfo, wishAudience } from '@/lib/format';
import type { WishPriority, WishStatus } from '@/lib/types';
import { Button, Chip, ErrorText, Field, Loading, Page } from '@/components/ui';
import { colors, radius, space, fonts } from '@/theme';
import { CategoryIcon } from '@/components/CategoryIcon';
import { Icon } from '@/components/Icon';
import { CATEGORIES, categoryOf, guessCategory } from '@/lib/categories';

type LinkRow = { url: string; price: string };

const MAX_IMAGES = 8;

/** Solo enlaces https: la web se sirve por https y el servidor también lo exige. */
const isHttpsUrl = (url: string) => /^https:\/\/[^\s/]+\.[^\s]+$/i.test(url.trim());

export default function WishFormScreen() {
  const { id, listId } = useLocalSearchParams<{ id?: string; listId?: string }>();
  const editing = !!id;
  const queryClient = useQueryClient();

  const { data: existing, isPending: loadingWish } = useQuery({
    queryKey: ['wish', id],
    queryFn: () => api.wishes.get(id!),
    enabled: editing,
  });
  const { data: myLists = [] } = useQuery({ queryKey: ['lists', 'mine'], queryFn: api.lists.mine });

  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [priority, setPriority] = useState<WishPriority>('Medium');
  const [status, setStatus] = useState<WishStatus>('Wished');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState('');
  const [links, setLinks] = useState<LinkRow[]>([]);
  const [listIds, setListIds] = useState<string[]>(listId ? [listId] : []);
  // La foto sale sola del enlace de la tienda; si no hay, se muestra el icono de la categoría.
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  // null = aún no la ha elegido: se usa la que adivinamos por el nombre y el enlace.
  const [category, setCategory] = useState<string | null>(null);
  const lastImported = useRef<string | null>(null);
  const importTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [importUrl, setImportUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importedFrom, setImportedFrom] = useState<string | null>(null);

  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Al llegar el deseo a editar, se copia una vez al formulario (ajuste de estado durante el render,
  // el patrón que recomienda React en lugar de un efecto).
  const [loadedId, setLoadedId] = useState<string | null>(null);
  if (existing && loadedId !== existing.id) {
    setLoadedId(existing.id);
    setTitle(existing.title);
    setPrice(existing.price?.toString().replace('.', ',') ?? '');
    setPriority(existing.priority);
    setStatus(existing.status);
    setDescription(existing.description ?? '');
    setNotes(existing.notes ?? '');
    setTags(existing.tags.join(', '));
    setLinks(existing.links.map((l) => ({ url: l.url, price: l.price?.toString() ?? '' })));
    setListIds(existing.listIds);
    setImageUrls(existing.images.map((i) => i.url));
    setCategory(existing.category);
  }

  const guessed = guessCategory(title, importedFrom, ...links.map((l) => l.url), importUrl);
  const chosenCategory = category ?? guessed ?? 'otros';
  const audience = wishAudience(listIds, myLists);

  if (editing && loadingWish) return <Loading />;

  const addImageUrl = (url: string) =>
    setImageUrls((urls) => (urls.includes(url) || urls.length >= MAX_IMAGES ? urls : [...urls, url]));

  /** Añade el enlace a la lista de tiendas (en el primer hueco libre) si aún no está. */
  const addLink = (url: string, linkPrice: string) => {
    setLinks((ls) => {
      if (ls.some((l) => l.url.trim() === url)) return ls;
      const empty = ls.findIndex((l) => !l.url.trim());
      if (empty >= 0) return ls.map((l, i) => (i === empty ? { url, price: linkPrice } : l));
      return [...ls, { url, price: linkPrice }];
    });
  };

  const importFromLink = async (raw = importUrl) => {
    const url = raw.trim();
    lastImported.current = url;
    setImporting(true);
    setImportError(null);
    try {
      const preview = await api.wishes.linkPreview(url);
      // No pisamos lo que ya has escrito: solo rellenamos los huecos.
      if (!title.trim() && preview.title) setTitle(preview.title);
      if (!price.trim() && preview.price != null) setPrice(String(preview.price).replace('.', ','));
      addLink(preview.url, preview.price != null ? String(preview.price).replace('.', ',') : '');
      if (preview.imageUrl && isHttpsUrl(preview.imageUrl)) addImageUrl(preview.imageUrl);
      setImportedFrom(preview.store ?? preview.url);
    } catch (e) {
      // Muchas tiendas grandes (Amazon, El Corte Inglés…) no dejan leer sus páginas desde un servidor.
      // El enlace sigue siendo útil: lo guardamos y el resto se rellena a mano.
      if (/^https?:\/\/\S+\.\S+/i.test(url)) {
        addLink(url, '');
        setImportError(`${(e as Error).message} Hemos añadido el enlace; completa el título y el precio a mano.`);
      } else {
        setImportError((e as Error).message);
      }
    } finally {
      setImporting(false);
    }
  };

  /** Al pegar un enlace de tienda se rellena solo, sin tener que pulsar «Rellenar». */
  const onImportUrlChange = (text: string) => {
    setImportUrl(text);
    if (importTimer.current) clearTimeout(importTimer.current);
    const url = text.trim();
    if (isHttpsUrl(url) && url !== lastImported.current) importTimer.current = setTimeout(() => void importFromLink(url), 600);
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    setErrors({});
    const body = {
      title,
      price: parsePrice(price),
      priority,
      status,
      description: description || null,
      notes: notes || null,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      links: links.filter((l) => l.url.trim()).map((l) => ({ url: l.url.trim(), price: parsePrice(l.price) })),
      listIds,
      imageUrls,
      category: chosenCategory,
    };
    try {
      const saved = editing ? await api.wishes.update(id!, body) : await api.wishes.create(body);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['wishes'] }),
        queryClient.invalidateQueries({ queryKey: ['wish', saved.id] }),
        queryClient.invalidateQueries({ queryKey: ['lists'] }),
        queryClient.invalidateQueries({ queryKey: ['tags'] }),
      ]);
      if (editing) router.back();
      else router.replace(`/wish/${saved.id}`);
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fieldErrors).length) {
        setErrors(e.fieldErrors);
        setError('Revisa los campos marcados.');
      } else setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const toggleList = (lid: string) => setListIds((ids) => (ids.includes(lid) ? ids.filter((x) => x !== lid) : [...ids, lid]));

  return (
    <Page>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <ErrorText message={error} />

          {/* Rellenar desde un enlace (fase 4) */}
          {!editing || !existing?.links.length ? (
            <View style={styles.importBox}>
              <Text style={styles.label}>¿Lo has visto en una tienda?</Text>
              <Text style={styles.hint}>Pega el enlace y rellenamos solos el nombre, el precio y la foto.</Text>
              <View style={styles.linkRow}>
                <TextInput
                  value={importUrl}
                  onChangeText={onImportUrlChange}
                  placeholder="https://…"
                  placeholderTextColor={colors.cardMuted}
                  autoCapitalize="none"
                  keyboardType="url"
                  style={[styles.input, { flex: 1 }]}
                />
                <Button title="Rellenar" variant="secondary" onPress={() => void importFromLink()} loading={importing} disabled={!importUrl.trim()} style={styles.importBtn} />
              </View>
              <ErrorText message={importError} />
              {importedFrom ? <Text style={styles.hint}>Datos tomados de {importedFrom}. Revísalos antes de guardar.</Text> : null}
            </View>
          ) : null}

          {/* Vista previa: la foto de la tienda o, si no hay, el icono de la categoría */}
          <Text style={styles.label}>Vista previa</Text>
          {imageUrls.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.images}>
              {imageUrls.map((url) => (
                <View key={url}>
                  <Image source={url} style={styles.thumb} contentFit="cover" />
                  <Pressable style={styles.remove} onPress={() => setImageUrls((u) => u.filter((x) => x !== url))} accessibilityLabel="Quitar foto">
                    <Text style={styles.removeText}>✕</Text>
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.previewRow}>
              <CategoryIcon category={chosenCategory} size={72} />
              <Text style={[styles.hint, { flex: 1, marginBottom: 0 }]}>
                Sin foto: se verá el icono de «{categoryOf(chosenCategory).label}». Si pegas el enlace de la tienda, intentamos traer su foto.
              </Text>
            </View>
          )}

          <Field label="¿Qué te gustaría?" value={title} onChangeText={setTitle} error={errors.title?.[0]} placeholder="Ej: Auriculares inalámbricos" testID="wish-title" />
          <Field label="Precio aproximado (€)" value={price} onChangeText={setPrice} error={errors.price?.[0]} keyboardType="decimal-pad" placeholder="Opcional" />

          <Text style={styles.label}>¿Cuánto lo quieres?</Text>
          <View style={styles.wrap}>
            {(['High', 'Medium', 'Low'] as WishPriority[]).map((p) => (
              <Chip key={p} label={priorityLabel[p]} selected={priority === p} onPress={() => setPriority(p)} />
            ))}
          </View>

          <Text style={styles.label}>Categoría</Text>
          <Text style={styles.hint}>{category ? 'Elige la que mejor encaje.' : guessed ? 'La hemos adivinado por el nombre; cámbiala si no es.' : 'Elige la que mejor encaje.'}</Text>
          <View style={styles.wrap}>
            {CATEGORIES.map((c) => {
              const selected = chosenCategory === c.key;
              return (
                <Pressable
                  key={c.key}
                  onPress={() => setCategory(c.key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={[styles.cat, selected && styles.catSelected]}
                >
                  <Icon name={c.icon} size={16} color={selected ? colors.white : colors.primary} />
                  <Text style={[styles.catText, selected && { color: colors.white }]}>{c.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <Field label="Descripción" value={description} onChangeText={setDescription} error={errors.description?.[0]} multiline placeholder="Cuéntalo con tus palabras" />
          <Field label="Detalles para acertar" value={notes} onChangeText={setNotes} error={errors.notes?.[0]} placeholder="Talla M, color azul, modelo 2026…" />

          <Text style={styles.label}>Enlaces a tiendas</Text>
          {links.map((link, i) => (
            <View key={i} style={styles.linkRow}>
              <TextInput
                value={link.url}
                onChangeText={(url) => setLinks((ls) => ls.map((l, j) => (j === i ? { ...l, url } : l)))}
                placeholder="https://…"
                placeholderTextColor={colors.cardMuted}
                autoCapitalize="none"
                keyboardType="url"
                style={[styles.input, { flex: 1 }, errors[`links[${i}].Url`] && { borderColor: colors.danger }]}
              />
              <TextInput
                value={link.price}
                onChangeText={(p) => setLinks((ls) => ls.map((l, j) => (j === i ? { ...l, price: p } : l)))}
                placeholder="€"
                placeholderTextColor={colors.cardMuted}
                keyboardType="decimal-pad"
                style={[styles.input, { width: 80 }]}
              />
              <Pressable onPress={() => setLinks((ls) => ls.filter((_, j) => j !== i))} hitSlop={8} accessibilityLabel="Quitar enlace">
                <Text style={{ fontSize: 18, color: colors.muted }}>✕</Text>
              </Pressable>
            </View>
          ))}
          {links.length < 10 ? <Button title="+ Añadir enlace" variant="ghost" onPress={() => setLinks((l) => [...l, { url: '', price: '' }])} style={{ alignSelf: 'flex-start' }} /> : null}

          <Field label="Etiquetas" value={tags} onChangeText={setTags} error={errors.tags?.[0]} autoCapitalize="none" placeholder="tecnología, libros…" hint="Separadas por comas. Te servirán para filtrar." />

          <Text style={styles.label}>¿Quién lo ve?</Text>
          <Text style={styles.hint}>Un deseo lo ve quien puede ver alguna de sus listas. Si no lo pones en ninguna, solo lo ves tú.</Text>
          {myLists.length ? (
            <View style={styles.wrap}>
              {myLists.map((l) => (
                <Chip key={l.id} label={`${visibilityInfo[l.visibility].icon} ${l.title} · ${visibilityInfo[l.visibility].label}`} selected={listIds.includes(l.id)} onPress={() => toggleList(l.id)} />
              ))}
            </View>
          ) : (
            <Text style={styles.hint}>Aún no tienes listas: de momento solo lo verás tú. Crea una lista para compartirlo.</Text>
          )}
          <View style={styles.audience}>
            <Text style={styles.audienceTitle}>
              {audience.icon} Lo verá: {audience.label}
            </Text>
            <Text style={[styles.hint, { marginBottom: 0 }]}>{audience.help}</Text>
          </View>

          {editing ? (
            <>
              <Text style={styles.label}>Estado</Text>
              <View style={styles.wrap}>
                <Chip label="Lo quiero" selected={status === 'Wished'} onPress={() => setStatus('Wished')} />
                <Chip label="✓ Ya lo tengo" selected={status === 'Received'} onPress={() => setStatus('Received')} />
                <Chip label="Archivar" selected={status === 'Archived'} onPress={() => setStatus('Archived')} />
              </View>
            </>
          ) : null}

          <Button title={editing ? 'Guardar cambios' : 'Guardar deseo'} onPress={save} loading={busy} disabled={!title.trim()} style={{ marginTop: space.xl }} testID="wish-save" />
        </ScrollView>
      </KeyboardAvoidingView>
    </Page>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.xl, paddingBottom: space.xxl * 2 },
  importBox: { backgroundColor: colors.panel, borderRadius: radius.lg, padding: space.lg, marginBottom: space.xl, gap: space.sm },
  importBtn: { minHeight: 46, paddingHorizontal: space.lg },
  label: { fontSize: 14, fontFamily: fonts.bold, color: colors.text, marginBottom: space.sm },
  hint: { fontSize: 13, color: colors.muted, marginBottom: space.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.lg },
  images: { gap: space.sm, marginBottom: space.lg, paddingTop: space.xs },
  thumb: { width: 96, height: 96, borderRadius: radius.md },
  audience: { backgroundColor: colors.panel, borderRadius: radius.md, padding: space.md, gap: 4, marginBottom: space.lg },
  audienceTitle: { fontSize: 14, fontFamily: fonts.bold, color: colors.text },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: space.lg, marginBottom: space.lg },
  cat: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.primary },
  catSelected: { backgroundColor: colors.primary },
  catText: { fontSize: 12, fontFamily: fonts.medium, color: colors.primary },
  remove: { position: 'absolute', top: -6, right: -6, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  removeText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.sm },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: space.xl,
    fontSize: 15,
    fontFamily: fonts.medium,
    color: colors.text,
  },
});
