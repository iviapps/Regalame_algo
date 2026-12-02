# Publicar Make A Wish en internet

Cuatro servicios, todos con plan gratuito. Tu PC no tiene que estar encendido: cada pieza corre en sus servidores.

| Pieza | Servicio | Qué guarda o ejecuta |
|---|---|---|
| Base de datos | **Neon** | PostgreSQL: usuarios, listas, deseos… |
| Fotos | **Cloudflare R2** | Las imágenes de los deseos |
| API (C#) | **Render** | Construye `backend/Dockerfile` y lo ejecuta |
| Web / PWA | **Vercel** | La app para iPhone y PC |

Después, para actualizar: `git push` a `main`. Render y Vercel vuelven a publicar solos.

> **Los secretos los pegas tú en cada panel.** No los escribas en el código, en el chat ni en commits.
> Guárdalos en tu gestor de contraseñas mientras haces la configuración.

Sigue los pasos en este orden: cada uno usa datos del anterior.

---

## 1. Neon (base de datos)

1. Crea una cuenta en **neon.tech** (puedes entrar con GitHub).
2. **Create project** → nombre `makeawish`, región **AWS Europe Central (Frankfurt)**, Postgres 17.
3. En **Connect**, copia la *connection string* (empieza por `postgresql://` y acaba en `sslmode=require`).
   Asegúrate de que **Connection pooling** está desactivado (la API ya gestiona sus conexiones y aplica las migraciones).

📋 Apunta: **URL de Neon**.

## 2. Cloudflare R2 (fotos)

1. Crea una cuenta en **dash.cloudflare.com** → menú **R2 Object Storage**. Te pedirá una tarjeta para activar R2; no cobra mientras estés dentro del plan gratuito (10 GB).
2. **Create bucket** → nombre `wish-images`, ubicación automática.
3. Dentro del bucket → **Settings** → **Public access** → **R2.dev subdomain** → *Allow*. Copia la URL pública (`https://pub-….r2.dev`).
4. Vuelve a **R2** → **Manage API tokens** → **Create API token**:
   - Permisos: **Object Read & Write**.
   - Aplicar a: **solo el bucket `wish-images`**.
   - Crear. Copia el **Access Key ID**, el **Secret Access Key** y el **endpoint** (`https://<ID de cuenta>.r2.cloudflarestorage.com`). El secreto solo se muestra una vez.

📋 Apunta: **endpoint**, **Access Key ID**, **Secret Access Key**, **URL pública r2.dev**.

## 3. Render (API)

1. Crea una cuenta en **render.com** con GitHub y da acceso al repo `All_I_Want_For_Xmas`.
2. **New** → **Blueprint** → elige el repo. Render lee `render.yaml` y te pide los valores secretos:

| Variable | Valor |
|---|---|
| `ConnectionStrings__Default` | URL de Neon |
| `Storage__ServiceUrl` | endpoint de R2 |
| `Storage__AccessKey` | Access Key ID de R2 |
| `Storage__SecretKey` | Secret Access Key de R2 |
| `Storage__PublicUrl` | URL pública r2.dev, sin barra final |
| `Cors__Origins` | De momento `https://example.invalid` (lo cambias en el paso 5) |

   `Jwt__SigningKey` no la tienes que poner: Render genera una aleatoria.
3. **Apply**. La primera construcción tarda unos minutos. Cuando el estado sea *Live*, abre `https://<tu-servicio>.onrender.com/health`: debe decir **Healthy**.

📋 Apunta: **URL de la API** (`https://makeawish-api-….onrender.com`).

## 4. Vercel (web / PWA)

1. Entra en **vercel.com** con GitHub → **Add New** → **Project** → importa `All_I_Want_For_Xmas`.
2. **Root Directory**: `frontend`. El resto lo toma de `frontend/vercel.json`.
3. **Environment Variables**: `EXPO_PUBLIC_API_URL` = URL de la API (sin barra final). Es pública, no es un secreto.
4. **Deploy**.

📋 Apunta: **URL de la web** (`https://….vercel.app`).

## 5. Cerrar el círculo

1. En Render → servicio → **Environment** → cambia `Cors__Origins` por la URL de la web de Vercel → **Save** (se redepliega solo).
2. Abre la web en el móvil, crea una cuenta, una lista y un deseo con foto.
3. En iPhone: Safari → Compartir → **Añadir a pantalla de inicio**.

## 6. APK de Android

Cuando la API esté publicada, dime su URL y preparo `eas.json`. Después:

```powershell
cd frontend
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

Al terminar, Expo te da un enlace al `.apk` para pasarlo a quien quieras.

---

## Qué esperar del plan gratuito

- **Render** apaga la API tras ~15 min sin uso: la primera petición después tarda 30–60 s. Con el plan *Starter* (~7 $/mes) no se duerme.
- **Neon** también se suspende sin uso, pero despierta en menos de un segundo.
- **r2.dev** está pensado para pruebas y tiene límites de tráfico; con un dominio propio en Cloudflare se quitan.

## Si algo falla

- **Render → Logs**: errores de arranque (variable que falta, conexión a Neon o R2).
- `/health` dice *Unhealthy*: la API no llega a la base de datos; revisa la URL de Neon.
- La web carga pero no inicia sesión: revisa `Cors__Origins` (URL exacta de Vercel, con `https://` y sin barra final).
- Las fotos no se ven: revisa `Storage__PublicUrl` y que el acceso público r2.dev esté activado.
