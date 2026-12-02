FROM node:24-alpine
WORKDIR /app
COPY fixtures.json .
COPY node/package*.json node/
RUN cd node && npm ci --omit=dev
COPY node/main.ts node/main.ts
ENV DEMO_HOST=0.0.0.0
USER node
CMD ["node", "node/main.ts"]
