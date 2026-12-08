import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Avatar, Empty, ErrorText, Page, ScreenHeader } from '@/components/ui';
import { colors, font, radius, shadow, space, TAB_BAR_SPACE } from '@/theme';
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
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: TAB_BAR_SPACE, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ marginBottom: space.md }}>
            <ScreenHeader title="Buscar amigos" subtitle="Encuentra a alguien y mira lo que le gustaría" />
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
            <Avatar name={item.displayName} size={48} />
            <View style={{ flex: 1 }}>
              <Text style={font.h2}>{item.displayName}</Text>
              <Text style={font.small}>@{item.username}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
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
    height: 50,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    paddingHorizontal: space.xl,
    fontSize: 15,
    color: colors.text,
    ...shadow,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    marginBottom: space.md,
    ...shadow,
  },
  chevron: { fontSize: 24, color: colors.muted },
});
