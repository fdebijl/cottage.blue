# syntax=docker/dockerfile:1
FROM node:24-alpine AS manifests
WORKDIR /app
COPY --parents package.json package-lock.json apps/*/package.json packages/*/package.json ./

FROM manifests AS web-build
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:alpine AS web
COPY --from=web-build /app/apps/web/dist /usr/share/nginx/html/
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY apps/web/nginx-security-headers.conf /etc/nginx/snippets/security-headers.conf
RUN nginx -t
# Pre-compress text assets at max level for gzip_static
RUN find /usr/share/nginx/html -type f \( -name "*.html" -o -name "*.css" -o -name "*.js" -o -name "*.svg" -o -name "*.json" \) -exec gzip -9 -k {} \;
EXPOSE 80
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --start-interval=1s CMD wget -qO /dev/null http://127.0.0.1/

FROM manifests AS node-service
ENV NODE_ENV=production
# Some libraries can also work with our build tools and the test database. Leaving out optional packages keeps those out.
RUN npm ci --omit=dev --omit=optional --no-audit --no-fund -w @cottage/server -w @cottage/ingest
COPY packages packages

FROM node-service AS server
COPY apps/server apps/server
USER node
EXPOSE 2567
HEALTHCHECK --interval=10s --timeout=3s --start-period=30s --start-interval=1s CMD wget -qO /dev/null http://127.0.0.1:2567/api/health
CMD ["node", "apps/server/src/main.ts"]

FROM node-service AS ingest
COPY apps/ingest apps/ingest
USER node
EXPOSE 2568
HEALTHCHECK --interval=10s --timeout=3s --start-period=30s --start-interval=1s CMD wget -qO /dev/null http://127.0.0.1:2568/
CMD ["node", "apps/ingest/src/main.ts"]
