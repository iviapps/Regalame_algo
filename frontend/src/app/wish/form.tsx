import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { api, ApiError, type PickedImage } from '@/lib/api';
import { parsePrice, priorityLabel } from '@/lib/format';
import type { Wish, WishPriority, WishStatus } from '@/lib/types';
import { Button, Chip, ErrorText, Field, Loading, Page } from '@/components/ui';
import { colors, radius, space } from '@/theme';

type LinkRow = { url: string; price: string };

const MAX_IMAGES = 8;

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
  const [images, setImages] = useState<Wish['images']>([]);
  const [pending, setPending] = useState<PickedImage[]>([]);
  // Importación desde enlace: la foto sugerida se descarga al guardar, si el deseo aún no tiene fotos.
  const [importUrl, setImportUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [suggestedImage, setSuggestedImage] = useState<string | null>(null);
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
    setImages(existing.images);
  }

  if (editing && loadingWish) return <Loading />;

  const pickImages = async () => {
    const free = MAX_IMAGES - images.length - pending.length;
    if (free <= 0) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: free,
      quality: 0.7, // comprime en el móvil antes de subir
    });
    if (result.canceled) return;
    setPending((p) => [...p, ...result.assets.slice(0, free).map((a) => ({ uri: a.uri, mimeType: a.mimeType, fileName: a.fileName, file: a.file }))]);
  };

  /** Añade el enlace a la lista de tiendas (en el primer hueco libre) si aún no está. */
  const addLink = (url: string, linkPrice: string) => {
    setLinks((ls) => {
      if (ls.some((l) => l.url.trim() === url)) return ls;
      const empty = ls.findIndex((l) => !l.url.trim());
      if (empty >= 0) return ls.map((l, i) => (i === empty ? { url, price: linkPrice } : l));
      return [...ls, { url, price: linkPrice }];
    });
  };

  const importFromLink = async () => {
    const url = importUrl.trim();
    setImporting(true);
    setImportError(null);
    try {
      const preview = await api.wishes.linkPreview(url);
      // No pisamos lo que ya has escrito: solo rellenamos los huecos.
      if (!title.trim() && preview.title) setTitle(preview.title);
      if (!price.trim() && preview.price != null) setPrice(String(preview.price).replace('.', ','));
      addLink(preview.url, preview.price != null ? String(preview.price).replace('.', ',') : '');
      setSuggestedImage(preview.imageUrl);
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

  const removeExistingImage = async (imageId: string) => {
    try {
      await api.wishes.removeImage(id!, imageId);
      setImages((imgs) => imgs.filter((i) => i.id !== imageId));
    } catch (e) {
      setError((e as Error).message);
    }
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
    };
    try {
      const saved = editing ? await api.wishes.update(id!, body) : await api.wishes.create(body);
      // Las imágenes se suben después de crear el deseo (necesitan su id).
      const failed: string[] = [];
      for (const img of pending) {
        await api.wishes.uploadImage(saved.id, img).catch((e: Error) => failed.push(e.message));
      }
      if (suggestedImage && images.length + pending.length === 0) {
        await api.wishes.imageFromUrl(saved.id, suggestedImage).catch((e: Error) => failed.push(`foto del enlace: ${e.message}`));
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['wishes'] }),
        queryClient.invalidateQueries({ queryKey: ['wish', saved.id] }),
        queryClient.invalidateQueries({ queryKey: ['lists'] }),
        queryClient.invalidateQueries({ queryKey: ['tags'] }),
      ]);
      if (failed.length) {
        setError(`Guardado, pero ${failed.length} imagen(es) no se pudieron subir: ${failed[0]}`);
        setPending([]);
        return;
      }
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
              <Text style={styles.hint}>Pega el enlace y rellenamos el nombre, el precio y la foto.</Text>
              <View style={styles.linkRow}>
                <TextInput
                  value={importUrl}
                  onChangeText={setImportUrl}
                  placeholder="https://…"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                  keyboardType="url"
                  style={[styles.input, { flex: 1 }]}
                />
                <Button title="Rellenar" variant="secondary" onPress={importFromLink} loading={importing} disabled={!importUrl.trim()} style={styles.importBtn} />
              </View>
              <ErrorText message={importError} />
              {importedFrom ? <Text style={styles.hint}>Datos tomados de {importedFrom}. Revísalos antes de guardar.</Text> : null}
            </View>
          ) : null}

          {/* Imágenes */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.images}>
            {images.map((img) => (
              <View key={img.id}>
                <Image source={img.url} style={styles.thumb} contentFit="cover" />
                <Pressable style={styles.remove} onPress={() => removeExistingImage(img.id)} accessibilityLabel="Quitar imagen">
                  <Text style={styles.removeText}>✕</Text>
                </Pressable>
              </View>
            ))}
            {pending.map((img, i) => (
              <View key={img.uri}>
                <Image source={img.uri} style={styles.thumb} contentFit="cover" />
                <Pressable style={styles.remove} onPress={() => setPending((p) => p.filter((_, j) => j !== i))} accessibilityLabel="Quitar imagen">
                  <Text style={styles.removeText}>✕</Text>
                </Pressable>
              </View>
            ))}
            {suggestedImage && images.length + pending.length === 0 ? (
              <View>
                <Image source={suggestedImage} style={styles.thumb} contentFit="cover" />
                <Pressable style={styles.remove} onPress={() => setSuggestedImage(null)} accessibilityLabel="Quitar foto sugerida">
                  <Text style={styles.removeText}>✕</Text>
                </Pressable>
              </View>
            ) : null}
            {images.length + pending.length < MAX_IMAGES ? (
              <Pressable style={[styles.thumb, styles.addImage]} onPress={pickImages} accessibilityRole="button">
                <Text style={{ fontSize: 28 }}>📷</Text>
                <Text style={{ color: colors.primary, fontWeight: '600', fontSize: 12 }}>Añadir foto</Text>
              </Pressable>
            ) : null}
          </ScrollView>

          <Field label="¿Qué te gustaría?" value={title} onChangeText={setTitle} error={errors.title?.[0]} placeholder="Ej: Auriculares inalámbricos" testID="wish-title" />
          <Field label="Precio aproximado (€)" value={price} onChangeText={setPrice} error={errors.price?.[0]} keyboardType="decimal-pad" placeholder="Opcional" />

          <Text style={styles.label}>¿Cuánto lo quieres?</Text>
          <View style={styles.wrap}>
            {(['High', 'Medium', 'Low'] as WishPriority[]).map((p) => (
              <Chip key={p} label={priorityLabel[p]} selected={priority === p} onPress={() => setPriority(p)} />
            ))}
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
                placeholderTextColor={colors.muted}
                autoCapitalize="none"
                keyboardType="url"
                style={[styles.input, { flex: 1 }, errors[`links[${i}].Url`] && { borderColor: colors.danger }]}
              />
              <TextInput
                value={link.price}
                onChangeText={(p) => setLinks((ls) => ls.map((l, j) => (j === i ? { ...l, price: p } : l)))}
                placeholder="€"
                placeholderTextColor={colors.muted}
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

          <Text style={styles.label}>Añadir a mis listas</Text>
          {myLists.length ? (
            <View style={styles.wrap}>
              {myLists.map((l) => (
                <Chip key={l.id} label={l.title} selected={listIds.includes(l.id)} onPress={() => toggleList(l.id)} />
              ))}
            </View>
          ) : (
            <Text style={styles.hint}>Aún no tienes listas. Podrás añadirlo más tarde.</Text>
          )}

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
  importBox: { backgroundColor: colors.card, borderRadius: radius.md, padding: space.lg, marginBottom: space.lg, gap: space.sm },
  importBtn: { minHeight: 46, paddingHorizontal: space.lg },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: space.sm },
  hint: { fontSize: 13, color: colors.muted, marginBottom: space.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.lg },
  images: { gap: space.sm, marginBottom: space.lg, paddingTop: space.xs },
  thumb: { width: 96, height: 96, borderRadius: radius.md },
  addImage: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft, gap: 2 },
  remove: { position: 'absolute', top: -6, right: -6, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' },
  removeText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.sm },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    paddingHorizontal: space.md,
    fontSize: 15,
    color: colors.text,
  },
});
