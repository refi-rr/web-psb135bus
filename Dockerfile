FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY index.html vite.config.js ./
COPY src ./src
COPY server ./server
COPY scripts ./scripts
COPY psb_assets ./psb_assets
RUN npm run test && npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production \
    PORT=5006 \
    DB_HOST=127.0.0.1 \
    DB_PORT=5432 \
    PGDATA=/var/lib/postgresql/data
RUN apt-get update \
    && apt-get install -y --no-install-recommends postgresql postgresql-contrib gosu curl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/server ./server
COPY docker/entrypoint.sh /usr/local/bin/lintas-entrypoint
RUN chmod +x /usr/local/bin/lintas-entrypoint \
    && mkdir -p /var/lib/postgresql/data /var/run/postgresql \
    && chown -R postgres:postgres /var/lib/postgresql /var/run/postgresql
VOLUME ["/var/lib/postgresql/data"]
EXPOSE 5006
HEALTHCHECK --interval=30s --timeout=5s --start-period=45s --retries=3 CMD curl -fsS http://127.0.0.1:5006/api/health || exit 1
ENTRYPOINT ["/usr/local/bin/lintas-entrypoint"]
