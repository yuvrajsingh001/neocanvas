# neoCanvas Express relay — Phase 2 premium (Azure Container Apps scale-to-zero)
# Local dogfood still uses `npm run dev` without Docker.
FROM node:22-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY .env.example ./.env.example

# Writable data dir (override with SQLITE_PATH / volume mount in ACA)
RUN mkdir -p /app/data/uploads /app/data/derived /app/data/ai /app/data/ota \
  && chown -R node:node /app

ENV NODE_ENV=production
ENV PORT=3000
# Default SQLite under /app/data — mount Azure Files here for durable single-replica,
# or set DATABASE_URL for Postgres (see docs/PHASE2_PREMIUM.md).
ENV SQLITE_PATH=/app/data/frame.db

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/index.js"]
