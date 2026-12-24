FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build

FROM alpine:3.25

# Alpine 3.25 carries the patched musl and BusyBox builds. Run nginx without
# root privileges and keep its PID and cache paths writable by its service user.
RUN apk add --no-cache nginx \
    && sed -i '/^user nginx;/d; s|pid /run/nginx.pid;|pid /tmp/nginx.pid;|' /etc/nginx/nginx.conf \
    && mkdir -p /var/cache/nginx /run/nginx /var/lib/nginx/tmp /var/log/nginx \
    && chown -R nginx:nginx /var/cache/nginx /run/nginx /var/lib/nginx /var/log/nginx
USER nginx

COPY --from=build /app/dist /usr/share/nginx/html

COPY nginx.conf /etc/nginx/http.d/default.conf

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
