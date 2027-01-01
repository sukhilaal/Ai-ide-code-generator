FROM node:22-alpine
WORKDIR /app
COPY shared/package*.json ./shared/
RUN cd shared && npm install --omit=dev
COPY shared/ ./shared/
COPY services/payment/package*.json ./services/payment/
RUN cd services/payment && npm install --omit=dev
COPY services/payment/ ./services/payment/
WORKDIR /app/services/payment
EXPOSE 8006
CMD ["npm", "start"]
