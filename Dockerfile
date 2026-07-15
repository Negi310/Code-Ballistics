# syntax=docker/dockerfile:1

FROM node:22-alpine AS frontend-build

WORKDIR /app

COPY package.json package-lock.json ./
# Frontend compilation does not use the server-only native packages. Skipping
# lifecycle scripts avoids compiling argon2 and packaging tools in this stage.
RUN npm ci --ignore-scripts

COPY index.html vite.config.ts tsconfig*.json ./
COPY public ./public
COPY src ./src

RUN npm run build

FROM caddy:2-alpine

RUN apk add --no-cache curl

COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=frontend-build /app/dist /srv
