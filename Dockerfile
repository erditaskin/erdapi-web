FROM node:24.22.1-bookworm-slim
WORKDIR /app
RUN npm install -g pnpm@10.28.0
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY index.html tsconfig*.json vite.config.ts ./
COPY src src
COPY server server
RUN pnpm typecheck && pnpm build \
    && mkdir -p node_modules/.vite-temp && chown node:node node_modules/.vite-temp
USER node
EXPOSE 3212
CMD ["./node_modules/.bin/vite", "preview", "--host", "0.0.0.0", "--port", "3212", "--strictPort"]
