FROM node:22-alpine
WORKDIR /app
COPY shared/package*.json ./shared/
RUN cd shared && npm install --omit=dev
COPY shared/ ./shared/
COPY services/file/package*.json ./services/file/
RUN cd services/file && npm install --omit=dev
COPY services/file/ ./services/file/
WORKDIR /app/services/file
EXPOSE 8003
CMD ["npm", "start"]
