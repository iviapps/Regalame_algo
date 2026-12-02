# syntax=docker/dockerfile:1
# --- Build de la versión web (PWA) ---
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
# .npmrc lleva ignore-scripts=true: no se ejecutan scripts de instalación de dependencias.
RUN npm ci --ignore-scripts
COPY . .
# Solo una URL pública (acaba en el JavaScript del navegador). Nunca claves aquí.
ARG EXPO_PUBLIC_API_URL=http://localhost:5080
ENV EXPO_PUBLIC_API_URL=$EXPO_PUBLIC_API_URL
RUN npx expo export -p web

# --- Servidor estático (nginx sin privilegios de root) ---
FROM nginxinc/nginx-unprivileged:alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
