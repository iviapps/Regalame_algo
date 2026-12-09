import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Avatar, Empty, ErrorText, Page, ScreenHeader, SearchBox } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { colors, fonts, space, TAB_BAR_SPACE } from '@/theme';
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
    <Page header={<ScreenHeader title="Buscar amigos" subtitle="Encuentra a alguien y mira lo que le gustaría" />}>
      <FlatList
        data={term.length >= 2 ? data : []}
        keyExtractor={(u) => u.id}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: TAB_BAR_SPACE, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ marginBottom: space.md, paddingTop: space.lg }}>
            <SearchBox
              inputRef={tourSearch}
              value={text}
              onChangeText={setText}
              placeholder="Busca por @usuario o nombre"
              autoCapitalize="none"
            />
            <ErrorText message={error?.message} />
          </View>
        }
        renderItem={({ item }) => (
          <Pressable style={styles.row} onPress={() => router.push(`/user/${item.username}`)}>
            <Avatar name={item.displayName} size={48} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.displayName}</Text>
              <Text style={styles.handle}>@{item.username}</Text>
            </View>
            <Icon name="chevron-forward" size={20} color={colors.text} />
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    backgroundColor: colors.card,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  name: { fontSize: 15, fontFamily: fonts.semibold, color: colors.cardText },
  handle: { fontSize: 12, fontFamily: fonts.regular, color: colors.cardMuted },
});
