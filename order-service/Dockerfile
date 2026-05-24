FROM --platform=linux/amd64 node:20-alpine

WORKDIR /app
RUN apk add --no-cache openssl

COPY package.json ./
RUN npm install

COPY prisma ./prisma
RUN npx prisma generate

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

EXPOSE 8000

CMD ["sh", "-c", "npx prisma db push && node dist/main.js"]
