FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build

FROM nginxinc/nginx-unprivileged:1-alpine-slim

# Refresh Alpine packages at build time so the runtime layer includes available
# security updates, then explicitly drop back to the image's unprivileged user.
USER root
RUN apk upgrade --no-cache
USER nginx

COPY --from=build /app/dist /usr/share/nginx/html

COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
