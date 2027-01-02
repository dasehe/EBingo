FROM node:22-alpine
WORKDIR /app/servidor
COPY servidor/package.json servidor/package-lock.json ./
RUN npm ci --omit=dev
COPY servidor/server.js ./
COPY index.html style.css sw.js manifest.webmanifest icon-192.png icon-512.png LICENSE /app/
COPY js /app/js
COPY vendor /app/vendor
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/salud || exit 1
CMD ["node","server.js"]
