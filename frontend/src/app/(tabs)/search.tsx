import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Empty, ErrorText, Page } from '@/components/ui';
import { colors, font, radius, shadow, space } from '@/theme';
import { useTourTarget } from '@/lib/tour';

export default function SearchUsersScreen() {
  const tourSearch = useTourTarget('search');
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setTerm(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);

  const { data = [], error, isFetching } = useQuery({
    queryKey: ['users', term],
    queryFn: () => api.users.search(term),
    enabled: term.length >= 2,
  });

  return (
    <Page>
      <FlatList
        data={term.length >= 2 ? data : []}
        keyExtractor={(u) => u.id}
        contentContainerStyle={{ padding: space.lg, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ marginBottom: space.md }}>
            <TextInput
              ref={tourSearch}
              value={text}
              onChangeText={setText}
              placeholder="🔍  Busca por @usuario o nombre"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              style={styles.search}
            />
            <ErrorText message={error?.message} />
          </View>
        }
        renderItem={({ item }) => (
          <Pressable style={styles.row} onPress={() => router.push(`/user/${item.username}`)}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{item.displayName.charAt(0).toUpperCase()}</Text>
            </View>
            <View>
              <Text style={font.h2}>{item.displayName}</Text>
              <Text style={font.small}>@{item.username}</Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          term.length < 2 ? (
            <Empty emoji="🔎" title="Encuentra a tus amigos" text="Mira sus listas públicas para acertar con el regalo." />
          ) : isFetching ? undefined : (
            <Empty emoji="🤷" title="Nadie con ese nombre" />
          )
        }
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  search: {
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.lg,
    fontSize: 15,
    color: colors.text,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    marginBottom: space.sm,
    ...shadow,
  },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 20, fontWeight: '800', color: colors.primary },
});
