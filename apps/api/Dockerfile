FROM node:20-alpine
WORKDIR /repo

# shared contracts first (cached unless shared/ changes)
COPY shared/package*.json shared/
RUN cd shared && npm ci
COPY shared shared
RUN cd shared && npm run build

# api
COPY apps/api/package*.json apps/api/
RUN cd apps/api && npm ci
COPY apps/api apps/api
RUN cd apps/api && npm run build

COPY migrations migrations

# writable upload area, owned by the non-root user
RUN mkdir -p /data/uploads && chown node:node /data/uploads

WORKDIR /repo/apps/api
USER node
CMD ["node", "dist/server.js"]