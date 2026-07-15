FROM node:22-alpine AS server-dependencies

WORKDIR /app

COPY package*.json ./
RUN apk add --no-cache python3 make g++ \
    && npm ci --omit=dev

FROM node:22-alpine

WORKDIR /app

COPY --from=server-dependencies --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node . .

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

USER node

CMD ["npm", "start"]
