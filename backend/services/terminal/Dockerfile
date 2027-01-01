FROM node:22-alpine
RUN apk add --no-cache python3 make g++ bash
WORKDIR /app
COPY shared/package*.json ./shared/
RUN cd shared && npm install --omit=dev
COPY shared/ ./shared/
COPY services/terminal/package*.json ./services/terminal/
RUN cd services/terminal && npm install --omit=dev
COPY services/terminal/ ./services/terminal/
WORKDIR /app/services/terminal
EXPOSE 8005
CMD ["npm", "start"]
