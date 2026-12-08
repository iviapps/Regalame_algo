import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTourTarget } from '@/lib/tour';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Avatar, Card, ErrorText, MenuRow, Page } from '@/components/ui';
import { colors, gradient, radius, space, TAB_BAR_SPACE } from '@/theme';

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
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingTop: insets.top + space.lg, gap: space.lg, paddingBottom: TAB_BAR_SPACE }}>
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <Avatar name={user.displayName} size={76} inverted />
          <Text style={styles.name}>{user.displayName}</Text>
          <Text style={styles.handle}>@{user.username}</Text>
          <Text style={styles.email}>{user.email}</Text>
          {user.canInvite ? <Text style={styles.admin}>Admin · puedes invitar</Text> : null}
        </LinearGradient>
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
        </Card>

        <Card>
          <MenuRow emoji="🧭" label="Ver el recorrido otra vez" onPress={replayTutorial} />
          <MenuRow emoji="🚪" label="Cerrar sesión" onPress={signOut} danger testID="logout" />
        </Card>
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 2, borderRadius: radius.xl, padding: space.xl, paddingTop: space.xxl },
  name: { fontSize: 24, fontWeight: '800', color: colors.white, marginTop: space.sm },
  handle: { fontSize: 15, color: 'rgba(255,255,255,0.9)', fontWeight: '600' },
  email: { fontSize: 13, color: 'rgba(255,255,255,0.75)' },
  admin: {
    marginTop: space.sm,
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: space.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});
