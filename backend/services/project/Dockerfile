FROM node:22-alpine
WORKDIR /app
COPY shared/package*.json ./shared/
RUN cd shared && npm install --omit=dev
COPY shared/ ./shared/
COPY services/project/package*.json ./services/project/
RUN cd services/project && npm install --omit=dev
COPY services/project/ ./services/project/
WORKDIR /app/services/project
EXPOSE 8002
CMD ["npm", "start"]
