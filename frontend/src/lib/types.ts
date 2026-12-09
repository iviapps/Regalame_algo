// Contrato con la API .NET (MakeAWish.Application). Mantener sincronizado.

export type WishPriority = 'Low' | 'Medium' | 'High';
export type WishStatus = 'Wished' | 'Received' | 'Archived';
export type ListVisibility = 'Private' | 'Public' | 'Friends' | 'Custom';

export interface User {
  id: string;
  username: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  onboardingCompleted: boolean;
  tourCompleted: boolean;
  canInvite: boolean;
}

export interface Invitation {
  id: string;
  note: string | null;
  createdAt: string;
  expiresAt: string;
  status: 'pending' | 'used' | 'expired' | 'revoked';
  usedByUsername: string | null;
}

export interface PublicUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface AuthResponse {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  user: User;
}

export interface WishLink {
  id: string;
  url: string;
  store: string | null;
  price: number | null;
}

export interface WishImage {
  id: string;
  url: string;
}

export interface Wish {
  id: string;
  ownerId: string;
  title: string;
  description: string | null;
  notes: string | null;
  price: number | null;
  currency: string;
  priority: WishPriority;
  status: WishStatus;
  tags: string[];
  /** Clave de la categoría (ver lib/categories). Null en deseos antiguos. */
  category: string | null;
  links: WishLink[];
  images: WishImage[];
  listIds: string[];
  /** Estado para quien mira. Null si el deseo es tuyo: nunca sabes quién lo reserva. */
  viewer: WishViewer | null;
  createdAt: string;
  updatedAt: string;
}

export interface WishViewer {
  isFavorite: boolean;
  isReservedByMe: boolean;
  isReservedByOther: boolean;
}

export interface WishInput {
  title: string;
  description?: string | null;
  notes?: string | null;
  price?: number | null;
  currency?: string;
  priority?: WishPriority;
  status?: WishStatus;
  tags?: string[];
  links?: { url: string; store?: string | null; price?: number | null }[];
  listIds?: string[];
  /** Enlaces https a fotos (de la tienda o de cualquier web). La app no aloja archivos. */
  imageUrls?: string[];
  category?: string | null;
}

export type WishSort = 'newest' | 'oldest' | 'price_asc' | 'price_desc' | 'priority' | 'title' | 'manual';

export interface WishQuery {
  listId?: string;
  favorites?: boolean;
  /** Deseos de otros que vas a regalar tú. */
  reservedByMe?: boolean;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  priority?: WishPriority;
  status?: WishStatus;
  tags?: string;
  sort?: WishSort;
  page?: number;
  pageSize?: number;
}

export interface Paged<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
}

export interface WishList {
  id: string;
  owner: PublicUser;
  isOwner: boolean;
  title: string;
  description: string | null;
  occasion: string | null;
  eventDate: string | null;
  coverImageUrl: string | null;
  visibility: ListVisibility;
  wishCount: number;
  previewImages: string[];
  createdAt: string;
  updatedAt: string;
}

export interface WishListInput {
  title: string;
  description?: string | null;
  occasion?: string | null;
  eventDate?: string | null;
  coverImageUrl?: string | null;
  visibility: ListVisibility;
}

// --- Fase 2: amistades, círculos y acceso por lista ---

export interface Friend {
  user: PublicUser;
  since: string;
}

export interface FriendRequest {
  id: string;
  user: PublicUser;
  incoming: boolean;
  createdAt: string;
}

export interface FriendRequests {
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
}

export interface Circle {
  id: string;
  name: string;
  members: PublicUser[];
  createdAt: string;
}

export type AccessEffect = 'Allow' | 'Deny';

export interface AccessRule {
  id: string;
  effect: AccessEffect;
  user: PublicUser | null;
  circle: { id: string; name: string } | null;
}

export interface ListAccess {
  visibility: ListVisibility;
  rules: AccessRule[];
}

export interface AccessRuleInput {
  subjectType: 'User' | 'Circle';
  subjectId: string;
  effect: AccessEffect;
}

// --- Fase 4: rellenar un deseo desde un enlace ---

export interface LinkPreview {
  url: string;
  title: string | null;
  imageUrl: string | null;
  price: number | null;
  currency: string | null;
  store: string | null;
}
