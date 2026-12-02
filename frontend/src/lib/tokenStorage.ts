import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// En Android el refresh token va cifrado en el Keystore del sistema (SecureStore).
// En web (PWA) SecureStore no existe: usamos localStorage. El access token solo vive en memoria.
const KEY = 'makeawish.refreshToken';

export const tokenStorage = {
  async get(): Promise<string | null> {
    if (Platform.OS === 'web') return globalThis.localStorage?.getItem(KEY) ?? null;
    return SecureStore.getItemAsync(KEY);
  },
  async set(token: string): Promise<void> {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.setItem(KEY, token);
      return;
    }
    await SecureStore.setItemAsync(KEY, token);
  },
  async clear(): Promise<void> {
    if (Platform.OS === 'web') {
      globalThis.localStorage?.removeItem(KEY);
      return;
    }
    await SecureStore.deleteItemAsync(KEY);
  },
};
