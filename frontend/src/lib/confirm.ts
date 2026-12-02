import { Alert, Platform } from 'react-native';

/** Confirmación nativa en móvil y window.confirm en web (Alert con botones no funciona en web). */
export function confirm(title: string, message: string, okLabel = 'Borrar'): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(globalThis.confirm?.(`${title}\n\n${message}`) ?? false);
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
      { text: okLabel, style: 'destructive', onPress: () => resolve(true) },
    ]),
  );
}
