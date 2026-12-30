FROM node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400 AS build

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build

FROM alpine:3.25@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e

# Alpine 3.25 carries the patched musl and BusyBox builds. Run nginx without
# root privileges and keep its PID and cache paths writable by its service user.
RUN apk add --no-cache nginx \
    && apk upgrade --available --no-cache \
    && sed -i '/^user nginx;/d; s|pid /run/nginx.pid;|pid /tmp/nginx.pid;|' /etc/nginx/nginx.conf \
    && mkdir -p /var/cache/nginx /run/nginx /var/lib/nginx/tmp /var/log/nginx \
    && chown -R nginx:nginx /var/cache/nginx /run/nginx /var/lib/nginx /var/log/nginx
USER nginx

COPY --from=build /app/dist /usr/share/nginx/html

COPY nginx.conf /etc/nginx/http.d/default.conf

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
