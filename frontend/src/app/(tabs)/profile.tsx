import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { router } from 'expo-router';
import { useTourTarget } from '@/lib/tour';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Avatar, Card, ErrorText, MenuRow, Page, ScreenHeader } from '@/components/ui';
import { colors, fonts, radius, space, TAB_BAR_SPACE } from '@/theme';

export default function ProfileScreen() {
  const tourFriends = useTourTarget('friends');
  const tourFavorites = useTourTarget('favorites');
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
    <Page header={<ScreenHeader title="Mi perfil" />}>
      <ScrollView contentContainerStyle={{ gap: space.lg, paddingBottom: TAB_BAR_SPACE, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        <View style={styles.hero}>
          <Avatar name={user.displayName} size={76} />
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
    padding: space.xl,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  name: { fontSize: 20, fontFamily: fonts.bold, color: colors.text, marginTop: space.sm },
  handle: { fontSize: 14, fontFamily: fonts.medium, color: colors.primary },
  email: { fontSize: 12, color: colors.muted },
  admin: {
    marginTop: space.sm,
    fontSize: 12,
    fontFamily: fonts.semibold,
    color: colors.primaryDark,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: space.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});
