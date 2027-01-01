FROM node:22-alpine
WORKDIR /app
COPY shared/package*.json ./shared/
RUN cd shared && npm install --omit=dev
COPY shared/ ./shared/
COPY services/ai/package*.json ./services/ai/
RUN cd services/ai && npm install --omit=dev
COPY services/ai/ ./services/ai/
WORKDIR /app/services/ai
EXPOSE 8004
CMD ["npm", "start"]
