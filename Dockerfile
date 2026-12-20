FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8082
ENV HOST=0.0.0.0

COPY package.json server.mjs ./
COPY public ./public

EXPOSE 8082

CMD ["node", "server.mjs"]
