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

const OPENNESS: ListVisibility[] = ['Private', 'Custom', 'Friends', 'Public'];

/**
 * Quién ve un deseo tuyo: lo ve quien puede ver alguna de las listas en las que está.
 * Si no está en ninguna lista (o todas son privadas), solo lo ves tú.
 */
export function wishAudience(listIds: string[], myLists: { id: string; title: string; visibility: ListVisibility }[]) {
  const lists = myLists.filter((l) => listIds.includes(l.id));
  const widest = lists.reduce<ListVisibility>((acc, l) => (OPENNESS.indexOf(l.visibility) > OPENNESS.indexOf(acc) ? l.visibility : acc), 'Private');
  if (lists.length === 0)
    return { icon: '🔒', label: 'Solo tú', help: 'No está en ninguna lista, así que nadie más lo ve. Añádelo a una lista para compartirlo.' };
  const where = lists.length === 1 ? `la lista «${lists[0].title}»` : `${lists.length} listas`;
  switch (widest) {
    case 'Public':
      return { icon: '🌍', label: 'Público', help: `Lo ve cualquiera que te busque, porque está en ${where} y al menos una es pública.` };
    case 'Friends':
      return { icon: '👥', label: 'Tus amigos', help: `Lo ven tus amigos, porque está en ${where}.` };
    case 'Custom':
      return { icon: '🎯', label: 'Algunas personas', help: `Lo ven solo las personas y círculos que elegiste en ${where}.` };
    default:
      return { icon: '🔒', label: 'Solo tú', help: `Está en ${where}, pero es privada: nadie más lo ve.` };
  }
}

/** "2026-12-25" → "25-12-2026" (como se escribe en España). */
export function isoToEsDate(iso: string | null | undefined): string {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
}

/** "25-12-2026" o "25/12/2026" → "2026-12-25". Null si no es una fecha real. */
export function esDateToIso(text: string): string | null {
  const m = text.trim().match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Pone los guiones mientras escribes: "25122026" → "25-12-2026". */
export function maskEsDate(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
}
