/**
 * PR #69 — thin stdio-to-remote MCP bridge (`npx @zayron-x/mcp`).
 *
 * Forwards newline-delimited JSON-RPC frames from stdin to the hosted
 * Streamable HTTP endpoint and writes each response frame to stdout.
 * `401` and `CREDIT_CAP_EXCEEDED` pass through untouched (the server
 * already returns them as clean JSON-RPC errors / isError results).
 * Never logs the API key. Config: `ZAYRON_MCP_URL`, `ZAYRON_API_KEY`,
 * or `--api-key <token>` / `--url <url>`.
 */

export const DEFAULT_MCP_URL = "https://mcp.zayron-x.co/mcp";

export function parseBridgeArgs(argv) {
  const args = { url: process.env.ZAYRON_MCP_URL || DEFAULT_MCP_URL, apiKey: process.env.ZAYRON_API_KEY || "" };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--api-key" && argv[i + 1]) args.apiKey = argv[++i];
    else if (a.startsWith("--api-key=")) args.apiKey = a.slice("--api-key=".length);
    else if (a === "--url" && argv[i + 1]) args.url = argv[++i];
    else if (a.startsWith("--url=")) args.url = a.slice("--url=".length);
  }
  return args;
}

/** Forward one parsed JSON-RPC frame; returns the parsed response frame. */
export async function forwardFrame(frame, options) {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const res = await fetchImpl(options.url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${options.apiKey}`,
    },
    body: JSON.stringify(frame),
  });
  const text = await res.text();
  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = null;
  }
  return { status: res.status, frame: parsed, raw: text };
}

/**
 * Run the bridge: read stdin line by line, forward each frame, write
 * each response as one stdout line. Returns the process exit code.
 * A missing API key fails closed (exit 2) without printing any secret.
 */
export async function runBridge(options) {
  const readLine = options.readLine;
  const writeLine = options.writeLine ?? ((line) => process.stdout.write(line));
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  if (!options.apiKey) {
    process.stderr.write("[zayron-mcp] missing API key: set ZAYRON_API_KEY or pass --api-key\n");
    return 2;
  }
  let buffer = "";
  const queue = [];
  let pumping = null;
  const pump = async () => {
    while (queue.length) {
      const frame = queue.shift();
      try {
        const { frame: response } = await forwardFrame(frame, { url: options.url, apiKey: options.apiKey, fetchImpl });
        if (response) writeLine(`${JSON.stringify(response)}\n`);
      } catch {
        writeLine(`${JSON.stringify({ jsonrpc: "2.0", id: frame?.id ?? null, error: { code: -32603, message: "Bridge upstream unavailable" } })}\n`);
      }
    }
  };
  const kick = () => {
    if (!pumping) pumping = pump().finally(() => { pumping = null; });
    return pumping;
  };
  for await (const chunk of readLine()) {
    buffer += chunk;
    let idx;
    while ((idx = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (!line) continue;
      let frame;
      try {
        frame = JSON.parse(line);
      } catch {
        writeLine(`${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } })}\n`);
        continue;
      }
      queue.push(frame);
      void kick();
    }
  }
  if (buffer.trim()) {
    try {
      queue.push(JSON.parse(buffer));
      void kick();
    } catch {
      /* trailing non-JSON is ignored */
    }
  }
  if (pumping) await pumping;
  while (queue.length) await kick();
  return 0;
}
