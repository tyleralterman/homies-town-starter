# Your town as one small server. It keeps everything it saves in /data.
FROM node:26-bookworm-slim
WORKDIR /app
COPY . .
RUN npm ci --ignore-scripts --omit=dev --prefix "Shared Town" && npm run build --prefix "Shared Town" && npm cache clean --force
ENV TOWN_DATA=/data NODE_ENV=production PORT=8080
EXPOSE 8080
CMD ["node","--max-old-space-size=256","Open my town.mjs","--live"]
