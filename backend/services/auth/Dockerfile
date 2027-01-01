FROM node:22-alpine
WORKDIR /app
COPY shared/package*.json ./shared/
RUN cd shared && npm install --omit=dev
COPY shared/ ./shared/
COPY services/auth/package*.json ./services/auth/
RUN cd services/auth && npm install --omit=dev
COPY services/auth/ ./services/auth/
WORKDIR /app/services/auth
EXPOSE 8001
CMD ["npm", "start"]
