# Política de seguridad

## Cómo informar de una vulnerabilidad

No abras un issue público. Escribe por un canal privado (por ejemplo, GitHub → Security → "Report a vulnerability")
con los pasos para reproducirla. Responderemos lo antes posible.

## Buenas prácticas del proyecto

- Ningún secreto en el código ni en el historial: variables de entorno y `.env` ignorado por git.
- Dependencias actualizadas con Dependabot.
- Análisis local con Entorno Sec (`entornosec scan`) antes de subir cambios.
