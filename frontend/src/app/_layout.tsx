// Lee el código de un enlace de invitación antes de que el router cambie la URL.
import '@/lib/inviteLink';
import { useState } from 'react';
import { Stack } from 'expo-router';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from '@/lib/auth';
import { ApiError } from '@/lib/api';
import { Loading } from '@/components/ui';
import { CoachMarks } from '@/components/CoachMarks';
import { colors, fonts } from '@/theme';
import { useFonts } from 'expo-font';
import { LeagueSpartan_600SemiBold } from '@expo-google-fonts/league-spartan/600SemiBold';
import { LeagueSpartan_700Bold } from '@expo-google-fonts/league-spartan/700Bold';
import { Poppins_400Regular } from '@expo-google-fonts/poppins/400Regular';
import { Poppins_500Medium } from '@expo-google-fonts/poppins/500Medium';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    LeagueSpartan_600SemiBold,
    LeagueSpartan_700Bold,
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            // No reintentamos errores del cliente (404, 403…): solo fallos de red/servidor.
            retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
          },
        },
      }),
  );

  // Sin las fuentes cargadas el texto saltaría de tipografía; si fallan, seguimos con las del sistema.
  if (!fontsLoaded && !fontError) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </AuthProvider>
    </QueryClientProvider>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;

  const signedIn = !!user;
  const needsWelcome = signedIn && !user.onboardingCompleted;

  // Recorrido con indicaciones: solo cuando ya pasó la bienvenida y aún no lo ha visto.
  const showTour = signedIn && !needsWelcome && user.tourCompleted === false;

  return (
    <View style={{ flex: 1 }}>
      <Stack
        screenOptions={{
          headerTintColor: colors.accent,
          headerTitleStyle: { color: colors.primary, fontFamily: fonts.title, fontSize: 20 },
          headerStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        {/* Enlace para poner una contraseña nueva: funciona con o sin sesión. */}
        <Stack.Screen name="reset-password" options={{ title: 'Nueva contraseña' }} />

        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>

        {/* Primera vez: "¿Ya conoces Make A Wish?" → tutorial o directo a la app. */}
        <Stack.Protected guard={needsWelcome}>
          <Stack.Screen name="welcome" options={{ headerShown: false }} />
        </Stack.Protected>

        <Stack.Protected guard={signedIn && !needsWelcome}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="wish/[id]" options={{ title: '' }} />
          <Stack.Screen name="wish/form" options={{ title: 'Deseo', presentation: 'modal' }} />
          <Stack.Screen name="list/[id]" options={{ title: '' }} />
          <Stack.Screen name="list/form" options={{ title: 'Lista', presentation: 'modal' }} />
          <Stack.Screen name="user/[username]" options={{ title: '' }} />
          <Stack.Screen name="friends" options={{ title: 'Amigos' }} />
          <Stack.Screen name="invitations" options={{ title: 'Invitar' }} />
          <Stack.Screen name="password-help" options={{ title: 'Cambiar contraseña de alguien' }} />
          <Stack.Screen name="favorites" options={{ title: 'Favoritos' }} />
          <Stack.Screen name="gifts" options={{ title: 'Lo que vas a regalar' }} />
          <Stack.Screen name="circles" options={{ title: 'Círculos' }} />
          <Stack.Screen name="circle/[id]" options={{ title: 'Círculo' }} />
          <Stack.Screen name="list/access/[id]" options={{ title: 'Quién ve la lista' }} />
        </Stack.Protected>
      </Stack>
      {showTour ? <CoachMarks /> : null}
    </View>
  );
}
