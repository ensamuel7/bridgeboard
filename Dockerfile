# Build context: the repository root, which holds web/ and api/.
#
#   docker build -t bridgeboard .
#
# Savy is fetched from its published module rather than the ../../Savy replace used in development, and the compiler is a
# published release: forward declarations and os.threadId, which Savy's per-thread transactions use, need DEX_VERSION or later.

ARG DEX_VERSION=v0.9.62

FROM node:24-bookworm-slim AS web
WORKDIR /src
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY web/package.json web/
RUN pnpm install --frozen-lockfile
COPY web/ web/
RUN pnpm build

FROM debian:bookworm-slim AS dex
ARG DEX_VERSION
ARG TARGETARCH
RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates && rm -rf /var/lib/apt/lists/*
RUN curl -fsSL --retry 3 "https://github.com/ensamuel7/dex/releases/download/${DEX_VERSION}/dex-linux-${TARGETARCH}.tar.gz" -o /tmp/dex.tar.gz \
    && tar -xzf /tmp/dex.tar.gz -C /usr/local/bin dex && chmod +x /usr/local/bin/dex

FROM debian:bookworm-slim AS api
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc libc6-dev pkg-config git ca-certificates libcurl4-openssl-dev libsqlite3-dev libssl-dev libpq-dev libhiredis-dev libdeflate-dev \
    && rm -rf /var/lib/apt/lists/*
COPY --from=dex /usr/local/bin/dex /usr/local/bin/dex
WORKDIR /api
COPY api/dex.mod api/dex.sum ./
RUN sed -i '/^replace /d' dex.mod && dex mod download
COPY api/ ./
RUN sed -i '/^replace /d' dex.mod && dex build main.dx --no-format

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 libsqlite3-0 libcurl4 libssl3 libhiredis0.14 libdeflate0 ca-certificates tini \
    && rm -rf /var/lib/apt/lists/* && useradd -r -u 1000 bridgeboard
WORKDIR /app
COPY --from=api /api/build/main /usr/local/bin/bridgeboard
COPY --from=web /src/web/dist ./public
COPY docker/start.sh /usr/local/bin/start
COPY api/database/seeders/files ./database/seeders/files
RUN mkdir -p storage/app && chown -R bridgeboard /app
USER bridgeboard
ENV APP_PORT=8000 BROADCAST_CONNECTION=livething BROADCAST_PORT=8080 QUEUE_CONNECTION=database CACHE_STORE=database
EXPOSE 8000 8080
VOLUME ["/app/storage"]
ENTRYPOINT ["tini", "--", "start"]
