# Container version of the reviews API (lab 9). Build context: serverless/.
# The same handler that runs in Lambda (lab 8) is served over plain HTTP.

# The AWS SDK is part of the Lambda runtime, but not of the node image.
FROM oven/bun:1.4.4-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY lambda ./lambda
COPY container ./container
USER node
EXPOSE 3000
# Run node directly (no npm/shell), so SIGTERM reaches the server.
CMD ["node", "container/main.mjs"]
