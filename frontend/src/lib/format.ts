import type { ListVisibility, WishPriority } from './types';

export function formatPrice(price: number | null | undefined, currency = 'EUR') {
  if (price == null) return null;
  try {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency }).format(price);
  } catch {
    return `${price.toFixed(2)} ${currency}`;
  }
}

export const priorityLabel: Record<WishPriority, string> = {
  High: '★★★ Lo quiero mucho',
  Medium: '★★ Me gustaría',
  Low: '★ Si sobra',
};

export const priorityStars: Record<WishPriority, string> = { High: '★★★', Medium: '★★', Low: '★' };

export const visibilityInfo: Record<ListVisibility, { icon: string; label: string; help: string }> = {
  Private: { icon: '🔒', label: 'Privada', help: 'Solo tú la ves.' },
  Public: { icon: '🌍', label: 'Pública', help: 'Cualquier usuario que te busque.' },
  Friends: { icon: '👥', label: 'Amigos', help: 'Solo tus amigos aceptados.' },
  Custom: { icon: '🎯', label: 'Personalizada', help: 'Eliges quién sí, quién no y qué círculos.' },
};

/** "15,5" → 15.5 ; "" → null */
export function parsePrice(text: string): number | null {
  const n = Number(text.replace(',', '.').trim());
  return text.trim() === '' || Number.isNaN(n) ? null : n;
}
