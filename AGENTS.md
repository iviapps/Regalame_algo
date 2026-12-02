# Instrucciones para Codex y otros agentes

<!-- entorno-sec:start -->
## Seguridad (gestionado por Entorno Sec)

Stack detectado: Docker Compose, Docker, .NET, GitHub Actions, Next.js, Node.js, React.

### Reglas
- No leas, muestres ni copies el contenido de `.env`, `*.pem`, `*.key` ni de ningún archivo de credenciales. Para saber qué variables existen, usa `.env.example`.
- Nunca escribas secretos reales en el código, en los tests, en los logs ni en los commits. Usa variables de entorno y deja un valor de ejemplo en `.env.example`.
- Las claves con coste (IA, nube, pagos, SMS, email) nunca van en el frontend: se usan desde un backend propio (patrón BFF) con autenticación y límite de peticiones.
- No ejecutes código de terceros en local (repositorios desconocidos, scripts descargados). Antes, analízalo con `entornosec inspect <url>`.
- Instala dependencias con pnpm 10 o Bun (bloquean por defecto los scripts de instalación de las dependencias) o con `npm install --ignore-scripts`.
- No apliques arreglos de seguridad sin aprobación explícita: propón el cambio, explica el riesgo y espera la confirmación.
- Si encuentras un secreto ya subido, avisa: borrarlo no basta, hay que rotarlo.

### Reglas de este stack
- En `docker-compose.yml` usa `env_file` (con un .env ignorado) o `secrets:`; nunca contraseñas escritas.
- Nada de secretos en `ENV`/`ARG` (quedan en las capas). Usa `RUN --mount=type=secret` y un `.dockerignore` que excluya `.env*`, `.git`, `*.pem` y `*.key`.
- En desarrollo usa `dotnet user-secrets`; en producción, variables de entorno o Azure Key Vault. Nunca secretos en `appsettings*.json`, `web.config` ni `*.pubxml`.
- Secretos solo vía `${{ secrets.* }}`; `permissions` mínimos; nunca `pull_request_target` con checkout del código del PR.
- Los secretos solo en Route Handlers, Server Actions o código con `import "server-only"`; nunca en variables `NEXT_PUBLIC_*`. Usa `productionBrowserSourceMaps: false`.
- Todo lo que empieza por `VITE_`, `REACT_APP_` o `NEXT_PUBLIC_` acaba en el bundle público: nunca pongas ahí claves privadas.

### Herramienta
- `entornosec scan` — antes de cada commit y tras añadir configuración o dependencias nuevas.
- `entornosec inspect <url>` — antes de clonar o instalar código ajeno.
- Último informe: `.entornosec/report.json` (legible por la IA) y `.entornosec/report.html` (para personas).

Este bloque lo regenera `entornosec init`; el resto del archivo no se toca.
<!-- entorno-sec:end -->
