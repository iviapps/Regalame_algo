# Publicar Make A Wish en internet

Tres servicios, todos con plan gratuito y sin tarjeta. Tu PC no tiene que estar encendido: cada pieza corre en sus servidores.

| Pieza | Servicio | Qué guarda o ejecuta |
|---|---|---|
| Base de datos | **Neon** | PostgreSQL: usuarios, listas, deseos… |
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

## 2. Render (API)

1. Crea una cuenta en **render.com** con GitHub y da acceso al repo `All_I_Want_For_Xmas`.
2. **New** → **Blueprint** → elige el repo. Render lee `render.yaml` y te pide los valores secretos:

| Variable | Valor |
|---|---|
| `ConnectionStrings__Default` | URL de Neon |
| `Cors__Origins` | De momento `https://example.invalid` (lo cambias en el paso 4) |

   `Jwt__SigningKey` y `Registration__InviteCode` no las tienes que poner: Render genera valores aleatorios. El segundo es el código maestro para crear tu cuenta de admin: ver [INVITACIONES.md](INVITACIONES.md).
3. **Apply**. La primera construcción tarda unos minutos. Cuando el estado sea *Live*, abre `https://<tu-servicio>.onrender.com/health`: debe decir **Healthy**.

📋 Apunta: **URL de la API** (`https://makeawish-api-….onrender.com`).

## 3. Vercel (web / PWA)

1. Entra en **vercel.com** con GitHub → **Add New** → **Project** → importa `All_I_Want_For_Xmas`.
2. **Root Directory**: `frontend`. El resto lo toma de `frontend/vercel.json`.
3. **Environment Variables**: `EXPO_PUBLIC_API_URL` = URL de la API (sin barra final). Es pública, no es un secreto.
4. **Deploy**.

📋 Apunta: **URL de la web** (`https://….vercel.app`).

## 4. Cerrar el círculo

1. En Render → servicio → **Environment** → cambia `Cors__Origins` por la URL de la web de Vercel → **Save** (se redepliega solo).
2. Abre la web en el móvil, crea tu cuenta con el código maestro, una lista y un deseo con foto (pega el enlace del producto: la foto se importa sola).
3. En iPhone: Safari → Compartir → **Añadir a pantalla de inicio**.

## 5. APK de Android

Cuando la API esté publicada, dime su URL y preparo `eas.json`. Después:

```powershell
cd frontend
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

Al terminar, Expo te da un enlace al `.apk` para pasarlo a quien quieras.

---

## Qué esperar del plan gratuito

- **Render** apaga la API tras ~15 min sin uso: la primera petición después tarda 30–60 s. Para evitarlo gratis, crea en **cron-job.org** (sin tarjeta) una tarea que abra `https://<tu-api>.onrender.com/health` cada 10 minutos. Un solo servicio cabe en las 750 h gratuitas al mes.
- **Neon** también se suspende sin uso, pero despierta en menos de un segundo.

## Si algo falla

- **Render → Logs**: errores de arranque (variable que falta o conexión a Neon).
- `/health` dice *Unhealthy*: la API no llega a la base de datos; revisa la URL de Neon.
- La web carga pero no inicia sesión: revisa `Cors__Origins` (URL exacta de Vercel, con `https://` y sin barra final).
- Una foto no se ve: algunas tiendas no dejan mostrar sus imágenes fuera de su web; usa el enlace de otra foto.
