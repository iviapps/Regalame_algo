# Invitaciones: guía para el admin

Make A Wish es **solo por invitación**. Nadie puede crear cuenta sin un enlace tuyo.

> Esta guía no contiene credenciales. Los valores que aparecen (`codigo-de-prueba-local`, `https://tu-web.vercel.app`…) son **ejemplos**.

## Cómo funciona

| Pieza | Qué es | Dónde vive |
|---|---|---|
| **Código maestro** | Sirve para crear **tu** cuenta de admin (la que puede invitar). | Render → `Registration__InviteCode`. Nunca en el código ni en git. |
| **Invitación** | Enlace personal para **una** persona. Sirve **una sola vez** y **caduca a la hora**. | Lo creas tú desde la app. En la base de datos solo se guarda su *hash*. |

- Quien entra con tu invitación pasa a ser **tu amigo** automáticamente.
- Las cuentas creadas con invitación **no pueden invitar**: solo la cuenta creada con el código maestro.
- Como mucho **10 registros por hora** desde la misma conexión, y **20 invitaciones pendientes** a la vez.

## 1. Primera vez: crear tu cuenta de admin

1. En **dashboard.render.com** → servicio `makeawish-api` → **Environment**.
2. Busca `Registration__InviteCode` y pulsa el ojo para ver su valor.
   - Si no existe: **Add Environment Variable** → clave `Registration__InviteCode`, valor un código largo inventado por ti (por ejemplo, cuatro palabras al azar con guiones) → **Save**. Render redespliega solo (1–2 min).
3. Abre la web → **Crear cuenta** → rellena tus datos y escribe el código maestro en **Código de invitación**.
4. Ya eres admin: en **Perfil** aparece **Invitar a alguien**.

## 2. Invitar a alguien

1. **Perfil** → **Invitar a alguien**.
2. En **¿Para quién?** escribe un nombre (opcional, solo lo ves tú) → **Crear invitación**.
3. Aparece el enlace, del estilo:

   ```
   https://tu-web.vercel.app/register#invite=EJEMPLO-NO-REAL-1234
   ```

4. Pulsa **Compartir o copiar** y envíaselo por WhatsApp, email, etc.

> El enlace **solo se muestra una vez**: el servidor no guarda el código, solo su huella. Si lo pierdes, anúlalo y crea otro.

Cuando la otra persona lo abre, ve **"Te han invitado"** con el código ya puesto: solo tiene que poner su nombre, usuario, email y contraseña.

## 3. Seguir y anular invitaciones

En **Invitar a alguien → Tus invitaciones**:

| Estado | Significado |
|---|---|
| **Pendiente** · caduca a las… | Aún nadie la ha usado. Puedes **Anular**. |
| **Usada por @usuario** | Ya se ha registrado esa persona. El enlace ya no vale. |
| **Caducada sin usar** | Pasó 1 hora sin usarse. Pulsa **Crear otra** y manda el enlace nuevo. |
| **Anulada** | La anulaste tú. El enlace ya no vale. |

Si mandaste un enlace a quien no era o crees que se ha reenviado: **Anular**.

## 4. Después de crear tu cuenta: guardar o quitar el código maestro

El código maestro da permiso de admin a quien lo use. Cuando ya tengas tu cuenta:

- **Recomendado:** Render → Environment → borra `Registration__InviteCode` → **Save**. Con eso solo se entra con invitaciones. Tu cuenta sigue siendo admin.
- Si algún día necesitas otra cuenta de admin, vuelve a crear la variable con un código nuevo, úsalo y bórrala otra vez.
- **Si crees que se ha filtrado:** cámbialo o bórralo en Render. Las cuentas ya creadas no se ven afectadas.

## Por qué es seguro

- **Un enlace, una persona:** si alguien lo reenvía, al segundo ya no le sirve. Si dos lo usan a la vez, solo entra uno.
- **Caduca a la hora** y lo puedes **anular** antes. Si alguien abre un enlace caducado, la app se lo dice nada más abrirlo y le pide que te solicite otro.
- **Solo se guarda el hash** del código (como con las contraseñas): ni con acceso a la base de datos se pueden usar los enlaces pendientes.
- **El código va después de `#`:** el navegador no lo envía al servidor, así que no queda en los registros de Vercel. La app además lo borra de la barra de direcciones y del historial nada más abrirlo.
- **Sin invitación no se revela nada:** el registro rechaza el código antes de comprobar si un email o usuario existe.
- **Límites de peticiones:** 10 registros por hora y 10 intentos de inicio de sesión por minuto por conexión.

## Probar en local (Docker)

En tu `.env` (copiado de `.env.example`), con valores **de ejemplo**:

```dotenv
REGISTRATION_OPEN=false
REGISTRATION_INVITE_CODE=codigo-de-prueba-local
```

```powershell
docker compose up -d --build
```

1. Abre `http://localhost:8080` → **Crear cuenta** con el código `codigo-de-prueba-local` → eres admin.
2. **Perfil → Invitar a alguien → Crear invitación**.
3. Abre el enlace en una ventana privada y crea la segunda cuenta.
4. Vuelve a abrir el mismo enlace: debe decir **"Esta invitación ya se usó."**

Con `REGISTRATION_OPEN=true` (valor por defecto en local) cualquiera se registra sin código y todas las cuentas pueden invitar: solo para desarrollo, **nunca en Render**.

## Si algo falla

| Síntoma | Causa probable |
|---|---|
| "Esta invitación ha caducado" | Pasó más de 1 hora. Crea otra desde **Invitar a alguien**. |
| "Esta invitación ya se usó" / "se anuló" | Crea otra. |
| "La invitación no es válida" | El enlace llegó cortado: cópialo entero. |
| No veo **Invitar a alguien** en Perfil | Tu cuenta no se creó con el código maestro. |
| El código maestro no funciona | La variable no está en Render, tiene espacios de más o Render aún no ha redesplegado. |
| Error 429 al registrarse | Más de 10 registros en una hora desde la misma conexión. Espera una hora. |
| En la APK, "Compartir" envía solo el código | Falta `EXPO_PUBLIC_WEB_URL` (URL de la web) al construir la APK. |
