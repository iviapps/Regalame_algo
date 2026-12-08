import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTourTarget } from '@/lib/tour';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Avatar, Card, ErrorText, MenuRow, Page } from '@/components/ui';
import { colors, fonts, radius, space, TAB_BAR_SPACE } from '@/theme';

export default function ProfileScreen() {
  const tourFriends = useTourTarget('friends');
  const tourFavorites = useTourTarget('favorites');
  const insets = useSafeAreaInsets();
  const { user, signOut, updateUser } = useAuth();
  const [error, setError] = useState<string | null>(null);
  if (!user) return null;

  const replayTutorial = async () => {
    try {
      updateUser(await api.me.update({ tourCompleted: false }));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Page>
      <ScrollView contentContainerStyle={{ gap: space.lg, paddingBottom: TAB_BAR_SPACE }}>
        <View style={[styles.hero, { paddingTop: insets.top + space.lg }]}>
          <Text style={styles.heroTitle}>Mi perfil</Text>
          <Avatar name={user.displayName} size={76} inverted />
          <Text style={styles.name}>{user.displayName}</Text>
          <Text style={styles.handle}>@{user.username}</Text>
          <Text style={styles.email}>{user.email}</Text>
          {user.canInvite ? <Text style={styles.admin}>Admin · puedes invitar</Text> : null}
        </View>
        <View style={{ paddingHorizontal: space.xl, gap: space.lg }}>
        <ErrorText message={error} />

        <Card>
          <View ref={tourFriends}>
            <MenuRow emoji="👥" label="Amigos y solicitudes" onPress={() => router.push('/friends')} />
          </View>
          <MenuRow emoji="🎁" label="Lo que vas a regalar" hint="Solo lo ves tú" onPress={() => router.push('/gifts')} />
          <View ref={tourFavorites}>
            <MenuRow emoji="❤️" label="Mis favoritos" onPress={() => router.push('/favorites')} />
          </View>
          <MenuRow emoji="⭕" label="Mis círculos" hint="Familia, trabajo… para decidir quién ve tus listas" onPress={() => router.push('/circles')} />
          {user.canInvite ? (
            <MenuRow emoji="💌" label="Invitar a alguien" onPress={() => router.push('/invitations')} testID="open-invitations" />
          ) : null}
          {user.canInvite ? (
            <MenuRow icon="key-outline" label="Contraseña olvidada de alguien" hint="Crea un enlace para que ponga una nueva" onPress={() => router.push('/password-help')} />
          ) : null}
        </Card>

        <Card>
          <MenuRow emoji="🧭" label="Ver el recorrido otra vez" onPress={replayTutorial} />
          <MenuRow emoji="🚪" label="Cerrar sesión" onPress={signOut} danger testID="logout" />
        </Card>
        </View>
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.primary,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    padding: space.xl,
  },
  heroTitle: { alignSelf: 'flex-start', fontSize: 20, fontFamily: fonts.title, color: colors.white, marginBottom: space.md },
  name: { fontSize: 22, fontFamily: fonts.title, color: colors.white, marginTop: space.sm },
  handle: { fontSize: 14, fontFamily: fonts.medium, color: colors.white },
  email: { fontSize: 12, color: 'rgba(255,255,255,0.85)' },
  admin: {
    marginTop: space.sm,
    fontSize: 12,
    fontFamily: fonts.semibold,
    color: colors.onAccent,
    backgroundColor: colors.accent,
    paddingHorizontal: space.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});
