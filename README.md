# 🎁 Make A Wish

Red social de listas de deseos: guarda lo que te gustaría (fotos, enlaces, precio, notas), organízalo en listas y decide quién puede verlas.

| Pieza | Tecnología | Carpeta |
|---|---|---|
| API | ASP.NET Core (.NET 10) · EF Core · PostgreSQL · JWT | [`backend/`](backend) |
| App | Expo (React Native) · Expo Router · TanStack Query | [`frontend/`](frontend) |
| Imágenes | Almacenamiento compatible con S3 (SeaweedFS en local, Supabase Storage en producción) | — |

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
| Imágenes | http://localhost:8333 |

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
dotnet user-secrets --project src/MakeAWish.Api set "Storage:AccessKey" "..."
dotnet user-secrets --project src/MakeAWish.Api set "Storage:SecretKey" "..."
dotnet run --project src/MakeAWish.Api      # http://localhost:5080
dotnet test
```

Nueva migración: `dotnet ef migrations add <Nombre> -p src/MakeAWish.Infrastructure -s src/MakeAWish.Api -o Persistence/Migrations`

## Publicar en internet

API en Render, base de datos en Neon, fotos en Supabase Storage y web en Vercel, todo con plan gratuito: paso a paso en [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md).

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
  MakeAWish.Infrastructure  EF Core/PostgreSQL, almacenamiento S3, hash de contraseñas
  MakeAWish.Api             Endpoints, JWT, CORS, rate limiting, errores
```

Endpoints principales (todos bajo `/api`, con `Authorization: Bearer` salvo `/auth`):

- `POST auth/register|login|refresh|logout`, `GET/PATCH me`
- `GET wishes?listId&q&minPrice&maxPrice&priority&status&tags&sort&page&pageSize`
- `GET|POST|PUT|DELETE wishes/{id}`, `POST wishes/{id}/images`, `GET wishes/tags`
- `GET|POST|PUT|DELETE lists/{id}`, `POST|DELETE lists/{id}/wishes`, `PUT lists/{id}/order`
- `GET users?q`, `GET users/{username}`, `GET users/{username}/lists`

## Hoja de ruta

- [x] Fase 1: cuentas, deseos (imágenes, enlaces, etiquetas, prioridad), listas, filtros y búsqueda
- [x] Amigos y círculos; visibilidad *Amigos* y *Personalizada* (ALLOW/DENY)
- [x] Reservas ocultas ("Lo regalo yo") y favoritos
- [x] Rellenar un deseo a partir de un enlace (OpenGraph)
- [x] Tutorial con coach marks sobre la UI real
