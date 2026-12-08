import { tokenStorage } from './tokenStorage';
import type {
  AccessRuleInput,
  AuthResponse,
  Circle,
  Friend,
  FriendRequest,
  FriendRequests,
  LinkPreview,
  ListAccess,
  Paged,
  PublicUser,
  User,
  Wish,
  WishInput,
  WishList,
  WishListInput,
  WishQuery, Invitation } from './types';

// Solo una URL pública: todo EXPO_PUBLIC_* acaba dentro de la app.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:5080').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
  }
}

// --- Sesión: access token en memoria, refresh token en almacenamiento seguro ---
let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;
let onSessionExpired: (() => void) | null = null;

export const session = {
  async start(auth: AuthResponse) {
    accessToken = auth.accessToken;
    await tokenStorage.set(auth.refreshToken);
  },
  async clear() {
    accessToken = null;
    await tokenStorage.clear();
  },
  onExpired(handler: () => void) {
    onSessionExpired = handler;
  },
  /** Intenta recuperar la sesión con el refresh token guardado. */
  async restore(): Promise<boolean> {
    return refresh();
  },
};

async function refresh(): Promise<boolean> {
  // Si varias peticiones caducan a la vez, solo se hace un refresh.
  refreshing ??= (async () => {
    const stored = await tokenStorage.get();
    if (!stored) return false;
    const res = await fetch(`${API_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: stored }),
    }).catch(() => null);
    if (!res?.ok) {
      if (res && res.status === 401) await session.clear();
      return false;
    }
    await session.start((await res.json()) as AuthResponse);
    return true;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers);
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, 'No hay conexión con el servidor.');
  }

  if (res.status === 401 && retry && !path.startsWith('/api/auth/')) {
    if (await refresh()) return request<T>(path, init, false);
    onSessionExpired?.();
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      body?.title ?? (res.status === 429 ? 'Demasiados intentos, espera un minuto.' : 'Algo ha fallado.'),
      body?.errors ?? {},
    );
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

const json = (body: unknown) => JSON.stringify(body);

function toQuery(params: object): string {
  const qs = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return qs ? `?${qs}` : '';
}

export const api = {
  auth: {
    register: (body: { email: string; username: string; displayName: string; password: string; inviteCode: string }) =>
      request<AuthResponse>('/api/auth/register', { method: 'POST', body: json(body) }),
    /** ¿Sigue valiendo este enlace de invitación? (antes de rellenar el registro) */
    checkInvitation: (code: string) =>
      request<{ valid: boolean; message: string | null }>('/api/auth/invitation', { method: 'POST', body: json({ code }) }),
    checkPasswordReset: (code: string) =>
      request<{ valid: boolean; message: string | null; username: string | null }>('/api/auth/password-reset/check', {
        method: 'POST',
        body: json({ code }),
      }),
    resetPassword: (code: string, newPassword: string) =>
      request<void>('/api/auth/password-reset', { method: 'POST', body: json({ code, newPassword }) }),
    login: (body: { login: string; password: string }) =>
      request<AuthResponse>('/api/auth/login', { method: 'POST', body: json(body) }),
    logout: async () => {
      const refreshToken = await tokenStorage.get();
      if (refreshToken)
        await request<void>('/api/auth/logout', { method: 'POST', body: json({ refreshToken }) }).catch(() => {});
    },
  },
  me: {
    get: () => request<User>('/api/me'),
    update: (body: { displayName?: string; onboardingCompleted?: boolean; tourCompleted?: boolean }) =>
      request<User>('/api/me', { method: 'PATCH', body: json(body) }),
  },
  wishes: {
    search: (q: WishQuery) => request<Paged<Wish>>(`/api/wishes${toQuery(q)}`),
    get: (id: string) => request<Wish>(`/api/wishes/${id}`),
    tags: () => request<string[]>('/api/wishes/tags'),
    create: (body: WishInput) => request<Wish>('/api/wishes', { method: 'POST', body: json(body) }),
    update: (id: string, body: WishInput) => request<Wish>(`/api/wishes/${id}`, { method: 'PUT', body: json(body) }),
    remove: (id: string) => request<void>(`/api/wishes/${id}`, { method: 'DELETE' }),
    /** Lee título, foto y precio de un enlace de tienda (el servidor descarga la página). */
    linkPreview: (url: string) => request<LinkPreview>('/api/wishes/link-preview', { method: 'POST', body: json({ url }) }),
    /** "Lo regalo yo": el dueño del deseo nunca lo sabe. */
    reserve: (id: string) => request<void>(`/api/wishes/${id}/reservation`, { method: 'PUT' }),
    unreserve: (id: string) => request<void>(`/api/wishes/${id}/reservation`, { method: 'DELETE' }),
    favorite: (id: string) => request<void>(`/api/wishes/${id}/favorite`, { method: 'PUT' }),
    unfavorite: (id: string) => request<void>(`/api/wishes/${id}/favorite`, { method: 'DELETE' }),
  },
  lists: {
    mine: () => request<WishList[]>('/api/lists'),
    get: (id: string) => request<WishList>(`/api/lists/${id}`),
    create: (body: WishListInput) => request<WishList>('/api/lists', { method: 'POST', body: json(body) }),
    update: (id: string, body: WishListInput) =>
      request<WishList>(`/api/lists/${id}`, { method: 'PUT', body: json(body) }),
    remove: (id: string) => request<void>(`/api/lists/${id}`, { method: 'DELETE' }),
    reorder: (id: string, wishIds: string[]) =>
      request<void>(`/api/lists/${id}/order`, { method: 'PUT', body: json({ wishIds }) }),
    access: (id: string) => request<ListAccess>(`/api/lists/${id}/access`),
    setAccess: (id: string, rules: AccessRuleInput[]) =>
      request<ListAccess>(`/api/lists/${id}/access`, { method: 'PUT', body: json({ rules }) }),
  },
  invitations: {
    list: () => request<Invitation[]>('/api/invitations'),
    /** El código solo llega en esta respuesta: el servidor no lo guarda. */
    create: (note: string | null) =>
      request<{ invitation: Invitation; code: string }>('/api/invitations', { method: 'POST', body: json({ note }) }),
    revoke: (id: string) => request<void>(`/api/invitations/${id}`, { method: 'DELETE' }),
  },
  passwordResets: {
    /** Solo admin. El código solo llega en esta respuesta: el servidor no lo guarda. */
    create: (username: string) =>
      request<{ username: string; displayName: string; expiresAt: string; code: string }>('/api/password-resets', {
        method: 'POST',
        body: json({ username }),
      }),
  },
  friends: {
    list: () => request<Friend[]>('/api/friends'),
    requests: () => request<FriendRequests>('/api/friends/requests'),
    send: (username: string) =>
      request<FriendRequest>('/api/friends/requests', { method: 'POST', body: json({ username }) }),
    accept: (requestId: string) => request<void>(`/api/friends/requests/${requestId}/accept`, { method: 'POST' }),
    /** Rechaza una solicitud recibida o cancela una enviada. */
    cancelRequest: (requestId: string) => request<void>(`/api/friends/requests/${requestId}`, { method: 'DELETE' }),
    remove: (userId: string) => request<void>(`/api/friends/${userId}`, { method: 'DELETE' }),
  },
  circles: {
    mine: () => request<Circle[]>('/api/circles'),
    create: (name: string) => request<Circle>('/api/circles', { method: 'POST', body: json({ name }) }),
    rename: (id: string, name: string) => request<Circle>(`/api/circles/${id}`, { method: 'PUT', body: json({ name }) }),
    remove: (id: string) => request<void>(`/api/circles/${id}`, { method: 'DELETE' }),
    setMembers: (id: string, userIds: string[]) =>
      request<Circle>(`/api/circles/${id}/members`, { method: 'PUT', body: json({ userIds }) }),
  },
  users: {
    search: (q: string) => request<PublicUser[]>(`/api/users${toQuery({ q })}`),
    get: (username: string) => request<PublicUser>(`/api/users/${encodeURIComponent(username)}`),
    lists: (username: string) => request<WishList[]>(`/api/users/${encodeURIComponent(username)}/lists`),
  },
};
