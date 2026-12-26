FROM node:22-alpine

WORKDIR /app

COPY package.json index.mjs glama.json server.json ./
COPY bin ./bin
COPY src ./src

RUN chmod +x /app/bin/zayron-mcp.mjs \
  && adduser -D -u 10001 zayron

USER zayron

ENV NODE_ENV=production
ENV ZAYRON_MCP_URL=https://mcp.zayron-x.co/mcp

ENTRYPOINT ["node", "/app/bin/zayron-mcp.mjs"]
