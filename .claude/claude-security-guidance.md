# Guía de seguridad del proyecto

Stack: Docker Compose, Docker, .NET, GitHub Actions, Next.js, Node.js, React.

## Qué revisar en cada cambio
- Secretos escritos en código, configuración, tests, Dockerfiles o pipelines.
- Claves con coste (IA, nube, pagos, SMS, email) accesibles desde el frontend o en variables públicas.
- Endpoints que llaman a servicios de pago sin autenticación ni rate limiting (denial of wallet).
- Archivos sensibles (`.env`, claves, `tfstate`) no cubiertos por `.gitignore` o `.dockerignore`.
- Scripts de instalación nuevos (`postinstall`, `setup.py`, MSBuild targets) y dependencias con nombres sospechosos.

## Específico de este stack
- En `docker-compose.yml` usa `env_file` (con un .env ignorado) o `secrets:`; nunca contraseñas escritas.
- Nada de secretos en `ENV`/`ARG` (quedan en las capas). Usa `RUN --mount=type=secret` y un `.dockerignore` que excluya `.env*`, `.git`, `*.pem` y `*.key`.
- En desarrollo usa `dotnet user-secrets`; en producción, variables de entorno o Azure Key Vault. Nunca secretos en `appsettings*.json`, `web.config` ni `*.pubxml`.
- Secretos solo vía `${{ secrets.* }}`; `permissions` mínimos; nunca `pull_request_target` con checkout del código del PR.
- Los secretos solo en Route Handlers, Server Actions o código con `import "server-only"`; nunca en variables `NEXT_PUBLIC_*`. Usa `productionBrowserSourceMaps: false`.
- Todo lo que empieza por `VITE_`, `REACT_APP_` o `NEXT_PUBLIC_` acaba en el bundle público: nunca pongas ahí claves privadas.

Generado por Entorno Sec (`entornosec init`).
