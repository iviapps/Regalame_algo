import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useTourTarget } from '@/lib/tour';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Button, ErrorText, Page } from '@/components/ui';
import { colors, font, radius, space } from '@/theme';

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
    <Page>
      <ScrollView contentContainerStyle={{ padding: space.xl, gap: space.lg }}>
        <View style={styles.card}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user.displayName.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={font.title}>{user.displayName}</Text>
          <Text style={font.small}>@{user.username}</Text>
          <Text style={font.small}>{user.email}</Text>
        </View>
        <ErrorText message={error} />
        <View ref={tourFriends}>
          <Button title="Amigos y solicitudes" variant="secondary" onPress={() => router.push('/friends')} />
        </View>
        {user.canInvite ? (
          <Button title="Invitar a alguien" variant="secondary" onPress={() => router.push('/invitations')} testID="open-invitations" />
        ) : null}
        <Button title="Mis círculos" variant="secondary" onPress={() => router.push('/circles')} />
        <View ref={tourFavorites}>
          <Button title="Mis favoritos" variant="secondary" onPress={() => router.push('/favorites')} />
        </View>
        <Button title="Ver el recorrido otra vez" variant="secondary" onPress={replayTutorial} />
        <Button title="Cerrar sesión" variant="danger" onPress={signOut} testID="logout" />
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: space.xs, backgroundColor: colors.card, borderRadius: radius.lg, padding: space.xl },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
  avatarText: { fontSize: 36, fontWeight: '800', color: colors.primary },
});
