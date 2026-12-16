# 🎁 Make A Wish

[![CI](https://github.com/iviapps/Regalame_algo/actions/workflows/ci.yml/badge.svg)](https://github.com/iviapps/Regalame_algo/actions/workflows/ci.yml)

Red social de listas de deseos: guarda lo que te gustaría (fotos, enlaces, precio, notas), organízalo en listas y decide quién puede verlas.

| Pieza | Tecnología | Carpeta |
|---|---|---|
| API | ASP.NET Core (.NET 10) · EF Core · PostgreSQL · JWT | [`backend/`](backend) |
| App | Expo (React Native) · Expo Router · TanStack Query | [`frontend/`](frontend) |
| Imágenes | Enlaces a fotos de la web (la de la tienda u otra): la app no aloja archivos | — |

Distribución: **Android** → APK (EAS Build) · **iPhone y PC** → web instalable (PWA).

## Arrancar en local

Requisitos: Docker Desktop, .NET SDK 10 y Node 22+.

```powershell
Copy-Item .env.example .env      # y rellena los valores (contraseñas largas y aleatorias)
docker compose up -d --build
```

| Servicio | URL |
|---|---|
| App web (PWA) | http://localhost:8080 |
| API | http://localhost:5080 (salud: `/health`) |

### Desarrollo del frontend (recarga en caliente)

```powershell
cd frontend
npm install          # .npmrc lleva ignore-scripts=true
npx expo start       # w = navegador · a = Android
```

Para probar en un móvil de tu red, pon la IP de tu PC en `frontend/.env`:
`EXPO_PUBLIC_API_URL=http://192.168.1.X:5080`, y añádela a `CORS_ORIGINS` si usas la web.

### Desarrollo del backend sin Docker

```powershell
cd backend
dotnet user-secrets --project src/MakeAWish.Api set "ConnectionStrings:Default" "Host=localhost;Database=makeawish;Username=makeawish;Password=..."
dotnet user-secrets --project src/MakeAWish.Api set "Jwt:SigningKey" "<64 caracteres aleatorios>"
dotnet run --project src/MakeAWish.Api      # http://localhost:5080
dotnet test
```

Nueva migración: `dotnet ef migrations add <Nombre> -p src/MakeAWish.Infrastructure -s src/MakeAWish.Api -o Persistence/Migrations`

## Publicar en internet

API en Render, base de datos en Neon y web en Vercel, todo con plan gratuito: paso a paso en [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md).

La app es solo por invitación: cómo crear tu cuenta de admin e invitar, en [docs/INVITACIONES.md](docs/INVITACIONES.md).

## APK de Android

1. Cuenta gratuita en expo.dev y `npx eas-cli@latest login`.
2. En expo.dev → proyecto → *Environment variables* (entorno `preview`): `EXPO_PUBLIC_API_URL` = URL pública de tu API.
3. `cd frontend; npx eas-cli@latest build -p android --profile preview` → te da un enlace al `.apk` para compartir.

La API tiene que estar publicada en internet (con HTTPS) para que la app funcione fuera de tu red.

## Estructura de la API

```
backend/src/
  MakeAWish.Domain          Entidades y VisibilityPolicy (quién ve qué)
  MakeAWish.Application     Casos de uso, DTOs y validación
  MakeAWish.Infrastructure  EF Core/PostgreSQL, hash de contraseñas, lectura segura de enlaces
  MakeAWish.Api             Endpoints, JWT, CORS, rate limiting, errores
```

Endpoints principales (todos bajo `/api`, con `Authorization: Bearer` salvo `/auth`):

- `POST auth/register|login|refresh|logout`, `GET/PATCH me`
- `GET wishes?listId&q&minPrice&maxPrice&priority&status&tags&sort&page&pageSize`
- `GET|POST|PUT|DELETE wishes/{id}`, `GET wishes/tags`, `POST wishes/link-preview`
- `PUT|DELETE wishes/{id}/reservation`, `PUT|DELETE wishes/{id}/favorite`
- `GET|POST|PUT|DELETE lists/{id}`, `POST|DELETE lists/{id}/wishes`, `PUT lists/{id}/order`
- `GET|PUT lists/{id}/access` (visibilidad personalizada)
- `GET|POST|DELETE friends…`, `GET|POST|PUT|DELETE circles…`, `PUT circles/{id}/members`
- `GET|POST|DELETE invitations`
- `GET users?q`, `GET users/{username}`, `GET users/{username}/lists`

## Hoja de ruta

- [x] Fase 1: cuentas, deseos (imágenes, enlaces, etiquetas, prioridad), listas, filtros y búsqueda
- [x] Amigos y círculos; visibilidad *Amigos* y *Personalizada* (ALLOW/DENY)
- [x] Reservas ocultas ("Lo regalo yo") y favoritos
- [x] Rellenar un deseo a partir de un enlace (OpenGraph)
- [x] Tutorial con coach marks sobre la UI real
- [x] Registro solo por invitación (enlaces personales de un solo uso)
- [x] Recuperación de contraseña
- [x] Categorías con icono y foto automática a partir del enlace
- [x] CI en GitHub Actions: build y tests del backend, tipos y lint del frontend
