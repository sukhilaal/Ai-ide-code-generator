FROM node:22-alpine
WORKDIR /app
COPY shared/package*.json ./shared/
RUN cd shared && npm install --omit=dev
COPY shared/ ./shared/
COPY gateway/package*.json ./gateway/
RUN cd gateway && npm install --omit=dev
COPY gateway/ ./gateway/
WORKDIR /app/gateway
EXPOSE 8000
CMD ["npm", "start"]
