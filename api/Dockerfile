FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src

ENV NODE_ENV=production
ENV APP_PORT=7002

EXPOSE 7002

CMD ["node", "src/main/server.js"]
