import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Iconos de línea (Ionicons), como los del kit. */
export function Icon({ name, size = 20, color = '#FFFFFF' }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons name={name} size={size} color={color} />;
}

/** Equivalencia de los emojis que usaban las pantallas con iconos de línea. */
export const EMOJI_ICON: Record<string, IconName> = {
  '🎁': 'gift-outline',
  '🎉': 'sparkles-outline',
  '👋': 'hand-left-outline',
  '🔒': 'lock-closed-outline',
  '🧭': 'compass-outline',
  '💌': 'mail-outline',
  '⭕': 'ellipse-outline',
  '🤝': 'people-outline',
  '🤷': 'help-circle-outline',
  '🔎': 'search-outline',
  '🚪': 'log-out-outline',
  '❤️': 'heart-outline',
  '👥': 'people-outline',
  '📋': 'list-outline',
  '🎄': 'gift-outline',
  '⏰': 'time-outline',
};
