#!/usr/bin/env node
import { parseBridgeArgs, runBridge } from "../src/bridge.mjs";

const args = parseBridgeArgs(process.argv.slice(2));

if (args.help) {
  process.stdout.write(
    [
      "@zayron-x/mcp — ZAYRON-X Hosted Remote MCP stdio bridge (v1.1.0)",
      "",
      "Usage:",
      "  ZAYRON_API_KEY=zx_live_... npx -y @zayron-x/mcp",
      "  npx -y @zayron-x/mcp --api-key zx_live_... [--url https://mcp.zayron-x.co/mcp]",
      "",
      "Notes:",
      "  - Unauthenticated initialize and tools/list calls are forwarded for schema discovery.",
      "  - Authenticated tools/call requests require ZAYRON_API_KEY (free $0 Discovery key at https://zayron-x.co/developers).",
      "  - Credit cap exhaustion returns HTTP 429 MONTHLY_CREDIT_CAP_EXCEEDED.",
      "",
    ].join("\n")
  );
  process.exit(0);
}

if (args.version) {
  process.stdout.write("1.1.0\n");
  process.exit(0);
}

async function* stdinLines() {
  process.stdin.setEncoding("utf8");
  let buffer = "";
  for await (const chunk of process.stdin) {
    buffer += chunk;
    let idx;
    while ((idx = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 1);
      yield line.endsWith("\n") ? line : `${line}\n`;
    }
  }
  if (buffer) yield buffer;
}

const code = await runBridge({ ...args, readLine: stdinLines });
process.exit(code);
