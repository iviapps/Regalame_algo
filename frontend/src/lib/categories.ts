import type { IconName } from '@/components/Icon';

export interface Category {
  key: string;
  label: string;
  icon: IconName;
  /** Palabras (sin tildes, en minúsculas) que delatan la categoría en el nombre, la tienda o el enlace. */
  words: string[];
}

/**
 * Catálogo de categorías. La clave es lo que se guarda en el servidor; el icono se dibuja cuando
 * el deseo no tiene foto. Para añadir una, basta con ponerla aquí (antes de "otros").
 */
export const CATEGORIES: Category[] = [
  { key: 'moviles', label: 'Móviles', icon: 'phone-portrait-outline', words: ['movil', 'iphone', 'smartphone', 'telefono', 'galaxy', 'xiaomi', 'pixel', 'funda'] },
  { key: 'ordenadores', label: 'Ordenadores', icon: 'laptop-outline', words: ['portatil', 'laptop', 'ordenador', 'macbook', 'pc gaming', 'monitor', 'teclado', 'raton', 'ipad', 'tablet'] },
  { key: 'tecnologia', label: 'Tecnología', icon: 'hardware-chip-outline', words: ['cargador', 'usb', 'smartwatch', 'gadget', 'tecnologia', 'electronica', 'alexa', 'echo', 'kindle', 'dron', 'router', 'mediamarkt', 'pccomponentes'] },
  { key: 'audio', label: 'Audio', icon: 'headset-outline', words: ['auricular', 'cascos', 'airpods', 'altavoz', 'headphone', 'earbuds', 'sonido', 'tocadiscos'] },
  { key: 'tele', label: 'Tele y cine en casa', icon: 'tv-outline', words: ['television', 'televisor', 'smart tv', 'proyector', 'barra de sonido'] },
  { key: 'videojuegos', label: 'Videojuegos', icon: 'game-controller-outline', words: ['playstation', 'ps5', 'xbox', 'nintendo', 'switch', 'videojuego', 'mando', 'steam', 'gaming', 'game'] },
  { key: 'fotografia', label: 'Fotografía', icon: 'camera-outline', words: ['camara', 'objetivo', 'gopro', 'polaroid', 'instax', 'tripode', 'fotografia'] },
  { key: 'maquillaje', label: 'Maquillaje', icon: 'color-palette-outline', words: ['maquillaje', 'labial', 'pintalabios', 'mascara de pestanas', 'rimel', 'base de maquillaje', 'sombra', 'colorete', 'sephora', 'kiko', 'makeup'] },
  { key: 'cuidado-personal', label: 'Cuidado personal', icon: 'sparkles-outline', words: ['crema', 'serum', 'skincare', 'champu', 'secador', 'plancha de pelo', 'cepillo', 'mascarilla', 'rizador', 'depiladora', 'druni', 'primor'] },
  { key: 'perfumes', label: 'Perfumes', icon: 'flask-outline', words: ['perfume', 'colonia', 'eau de', 'fragancia'] },
  { key: 'ropa', label: 'Ropa', icon: 'shirt-outline', words: ['camiseta', 'camisa', 'sudadera', 'jersey', 'pantalon', 'vaquero', 'vestido', 'falda', 'chaqueta', 'abrigo', 'pijama', 'zara', 'pull', 'bershka', 'mango', 'shein', 'h&m', 'ropa'] },
  { key: 'zapatos', label: 'Zapatos', icon: 'footsteps-outline', words: ['zapato', 'zapatilla', 'bota', 'sandalia', 'sneaker', 'tacon', 'nike', 'adidas', 'converse', 'vans', 'new balance'] },
  { key: 'bolsos', label: 'Bolsos y accesorios', icon: 'bag-handle-outline', words: ['bolso', 'mochila', 'cartera', 'monedero', 'cinturon', 'bufanda', 'gorro', 'gorra', 'maleta'] },
  { key: 'joyas', label: 'Joyas', icon: 'diamond-outline', words: ['collar', 'pulsera', 'anillo', 'pendiente', 'joya', 'pandora', 'tous', 'plata', 'oro'] },
  { key: 'relojes', label: 'Relojes', icon: 'watch-outline', words: ['reloj', 'watch', 'casio', 'garmin'] },
  { key: 'gafas', label: 'Gafas', icon: 'glasses-outline', words: ['gafas', 'sunglasses', 'ray-ban', 'rayban'] },
  { key: 'deporte', label: 'Deporte', icon: 'barbell-outline', words: ['pesas', 'mancuerna', 'yoga', 'esterilla', 'gimnasio', 'running', 'raqueta', 'padel', 'decathlon', 'deporte', 'fitness'] },
  { key: 'bicis', label: 'Bicis y patinetes', icon: 'bicycle-outline', words: ['bici', 'bicicleta', 'patinete', 'casco', 'skate'] },
  { key: 'libros', label: 'Libros', icon: 'book-outline', words: ['libro', 'novela', 'comic', 'manga', 'ebook', 'casa del libro', 'fnac', 'editorial'] },
  { key: 'musica', label: 'Música', icon: 'musical-notes-outline', words: ['vinilo', 'guitarra', 'piano', 'ukelele', 'disco', 'cd ', 'musica', 'spotify'] },
  { key: 'pelis', label: 'Pelis y series', icon: 'film-outline', words: ['pelicula', 'blu-ray', 'bluray', 'dvd', 'serie', 'netflix', 'hbo', 'disney'] },
  { key: 'juegos', label: 'Juegos de mesa y puzles', icon: 'extension-puzzle-outline', words: ['juego de mesa', 'puzzle', 'puzle', 'lego', 'cartas', 'ajedrez', 'catan'] },
  { key: 'juguetes', label: 'Juguetes y bebé', icon: 'happy-outline', words: ['juguete', 'peluche', 'muneca', 'bebe', 'carrito', 'toys', 'playmobil'] },
  { key: 'hogar', label: 'Hogar', icon: 'home-outline', words: ['sabanas', 'manta', 'cojin', 'edredon', 'toalla', 'aspiradora', 'roomba', 'ikea', 'hogar', 'lampara', 'mueble', 'sofa', 'silla'] },
  { key: 'cocina', label: 'Cocina', icon: 'restaurant-outline', words: ['sarten', 'olla', 'cafetera', 'freidora', 'airfryer', 'thermomix', 'batidora', 'cuchillo', 'vajilla', 'taza', 'cocina', 'nespresso'] },
  { key: 'decoracion', label: 'Decoración', icon: 'flower-outline', words: ['decoracion', 'vela', 'cuadro', 'poster', 'jarron', 'espejo', 'alfombra', 'lamina'] },
  { key: 'plantas', label: 'Plantas y jardín', icon: 'leaf-outline', words: ['planta', 'maceta', 'jardin', 'semillas', 'huerto', 'cactus'] },
  { key: 'bricolaje', label: 'Bricolaje', icon: 'hammer-outline', words: ['taladro', 'herramienta', 'destornillador', 'bricolaje', 'leroy', 'bosch'] },
  { key: 'mascotas', label: 'Mascotas', icon: 'paw-outline', words: ['perro', 'gato', 'mascota', 'collar para', 'pienso', 'arenero', 'tiendanimal', 'kiwoko'] },
  { key: 'viajes', label: 'Viajes', icon: 'airplane-outline', words: ['viaje', 'vuelo', 'hotel', 'escapada', 'booking', 'airbnb'] },
  { key: 'experiencias', label: 'Experiencias y entradas', icon: 'ticket-outline', words: ['entrada', 'concierto', 'teatro', 'experiencia', 'spa', 'masaje', 'curso', 'clase de', 'smartbox', 'wonderbox'] },
  { key: 'comida', label: 'Comida y bebida', icon: 'wine-outline', words: ['vino', 'cerveza', 'chocolate', 'gourmet', 'cesta', 'jamon', 'whisky', 'ginebra', 'te ', 'cafe en grano'] },
  { key: 'arte', label: 'Arte y manualidades', icon: 'brush-outline', words: ['pintura', 'acuarela', 'lienzo', 'rotulador', 'manualidad', 'ganchillo', 'lana', 'cricut'] },
  { key: 'papeleria', label: 'Papelería', icon: 'pencil-outline', words: ['agenda', 'cuaderno', 'libreta', 'boligrafo', 'pluma', 'estuche', 'papeleria', 'planner'] },
  { key: 'motor', label: 'Coche y moto', icon: 'car-sport-outline', words: ['coche', 'moto', 'neumatico', 'casco de moto', 'volante'] },
  { key: 'salud', label: 'Salud y bienestar', icon: 'fitness-outline', words: ['masajeador', 'bascula', 'tensiometro', 'vitamina', 'bienestar', 'meditacion'] },
  { key: 'tarjetas', label: 'Tarjetas regalo', icon: 'card-outline', words: ['tarjeta regalo', 'gift card', 'cheque regalo', 'vale'] },
  { key: 'otros', label: 'Otros', icon: 'gift-outline', words: [] },
];

const BY_KEY = new Map(CATEGORIES.map((c) => [c.key, c]));
export const OTHER = BY_KEY.get('otros')!;

export const categoryOf = (key: string | null | undefined): Category => (key && BY_KEY.get(key)) || OTHER;

const normalize = (s: string) =>
  ` ${s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[-_/.+?=&]+/g, ' ')} `;

/**
 * Adivina la categoría a partir del nombre, la tienda y el enlace (por palabras clave).
 * Es una sugerencia: el usuario la ve marcada y puede cambiarla. Gana la que más palabras coincide.
 */
export function guessCategory(...texts: (string | null | undefined)[]): string | null {
  const text = normalize(texts.filter(Boolean).join(' '));
  if (text.trim().length === 0) return null;
  let best: { key: string; score: number } | null = null;
  for (const c of CATEGORIES) {
    let score = 0;
    // Coincide al principio de palabra ("auricular" vale para "auriculares"; "oro" no salta con "tesoro").
    for (const w of c.words) if (text.includes(` ${w}`)) score += w.length > 5 ? 2 : 1;
    if (score > 0 && (!best || score > best.score)) best = { key: c.key, score };
  }
  return best?.key ?? null;
}
