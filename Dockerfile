FROM node:22-alpine

LABEL org.opencontainers.image.title="ZAYRON-X MCP Server" \
      org.opencontainers.image.description="Hosted Remote MCP stdio bridge for deterministic CISA SSVC v2.1 CVE triage, fake GitHub PoC verification, advisory mutation tracking, and 6-tool YARA-X static malware autopsy." \
      org.opencontainers.image.source="https://github.com/zayron-x/mcp" \
      org.opencontainers.image.url="https://zayron-x.co/mcp" \
      org.opencontainers.image.licenses="MIT"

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
