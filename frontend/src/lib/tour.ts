import { useCallback } from 'react';

// Cualquier View o TextInput sirve como objetivo: solo necesitamos medirlo en pantalla.
type Measurable = { measureInWindow: (cb: (x: number, y: number, width: number, height: number) => void) => void };

export interface TourRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TourStep {
  /** Pestaña donde está el elemento. */
  route: '/' | '/lists' | '/search' | '/profile';
  /** Id del elemento (ver useTourTarget). */
  target: string;
  title: string;
  text: string;
}

const targets = new Map<string, Measurable>();

/** Ref que registra un elemento como objetivo del recorrido: `<View ref={useTourTarget('id')}>`. */
export function useTourTarget(id: string) {
  return useCallback(
    (node: unknown) => {
      // React Native tipa los refs de forma compleja; aquí solo nos importa poder medir el nodo.
      const measurable = node as Measurable | null;
      if (measurable) targets.set(id, measurable);
      else targets.delete(id);
    },
    [id],
  );
}

/** Posición del elemento en pantalla, o null si no está montado o no tiene tamaño. */
export function measureTourTarget(id: string): Promise<TourRect | null> {
  const node = targets.get(id);
  if (!node) return Promise.resolve(null);
  return new Promise((resolve) => {
    node.measureInWindow((x, y, width, height) => {
      resolve(width > 0 && height > 0 ? { x, y, width, height } : null);
    });
  });
}

export const TOUR_STEPS: TourStep[] = [
  {
    route: '/',
    target: 'add-wish',
    title: 'Guarda tus deseos',
    text: 'Pulsa + para añadir algo que te gustaría. Pega el enlace de la tienda y rellenamos el nombre, el precio y la foto.',
  },
  {
    route: '/lists',
    target: 'add-list',
    title: 'Crea listas',
    text: 'Una lista por ocasión: Navidad, cumpleaños… Cada una tiene su propia visibilidad.',
  },
  {
    route: '/search',
    target: 'search',
    title: 'Encuentra a tus amigos',
    text: 'Busca a alguien por su @usuario y envíale una solicitud.',
  },
  {
    route: '/profile',
    target: 'friends',
    title: 'Amigos y círculos',
    text: 'Aquí gestionas tus amigos y tus círculos, para decidir quién ve cada lista.',
  },
  {
    route: '/profile',
    target: 'favorites',
    title: 'Favoritos y reservas',
    text: 'Guarda deseos de tus amigos con ☆. Con «Lo regalo yo» lo reservas sin que la persona dueña lo sepa.',
  },
];
