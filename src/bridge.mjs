/**
 * ZAYRON-X thin stdio-to-Streamable-HTTP MCP bridge (`npx -y @zayron-x/mcp`).
 *
 * Forwards newline-delimited JSON-RPC frames from stdin to the hosted
 * Streamable HTTP endpoint (`https://mcp.zayron-x.co/mcp`) and writes each
 * response frame to stdout.
 *
 * v1.1.0 upgrades:
 * - Supports unauthenticated `initialize`, `ping`, `notifications/initialized`,
 *   and `tools/list` so MCP inspectors (Glama, Smithery, Cline) can discover
 *   all 6 tools without crashing on startup.
 * - Sends `Accept: application/json, text/event-stream` per MCP Streamable HTTP.
 * - Preserves upstream `HTTP 401` and `HTTP 429 MONTHLY_CREDIT_CAP_EXCEEDED`
 *   cleanly as JSON-RPC errors without ever logging the API key.
 */

export const DEFAULT_MCP_URL = "https://mcp.zayron-x.co/mcp";

const PUBLIC_DISCOVERY_METHODS = new Set([
  "initialize",
  "notifications/initialized",
  "ping",
  "tools/list",
  "prompts/list",
  "resources/list",
]);

export function parseBridgeArgs(argv) {
  const args = {
    url: process.env.ZAYRON_MCP_URL || DEFAULT_MCP_URL,
    apiKey: process.env.ZAYRON_API_KEY || "",
    help: false,
    version: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") args.help = true;
    else if (a === "--version" || a === "-v") args.version = true;
    else if (a === "--api-key" && argv[i + 1]) args.apiKey = argv[++i];
    else if (a.startsWith("--api-key=")) args.apiKey = a.slice("--api-key=".length);
    else if (a === "--url" && argv[i + 1]) args.url = argv[++i];
    else if (a.startsWith("--url=")) args.url = a.slice("--url=".length);
  }
  return args;
}

function parseResponseBody(text, contentType) {
  if (!text || !text.trim()) return null;
  const trimmed = text.trim();
  if (contentType && contentType.includes("text/event-stream")) {
    const dataLines = trimmed
      .split(/\r?\n/)
      .filter((l) => l.startsWith("data:"))
      .map((l) => l.slice(5).trim())
      .filter(Boolean);
    for (let i = dataLines.length - 1; i >= 0; i--) {
      try {
        return JSON.parse(dataLines[i]);
      } catch {
        // continue scanning SSE events
      }
    }
    return null;
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    return null;
  }
}

/** Forward one parsed JSON-RPC frame; returns status, parsed frame, and raw text. */
export async function forwardFrame(frame, options) {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };
  const isUnauthDiscovery =
    frame &&
    typeof frame === "object" &&
    (frame.method === "initialize" ||
      frame.method === "notifications/initialized" ||
      frame.method === "tools/list" ||
      frame.method === "ping");
  if (options.apiKey && !isUnauthDiscovery) {
    headers.Authorization = `Bearer ${options.apiKey}`;
  }
  const res = await fetchImpl(options.url, {
    method: "POST",
    headers,
    body: JSON.stringify(frame),
  });
  const text = await res.text();
  const contentType = res.headers?.get?.("content-type") || "";
  let parsed = parseResponseBody(text, contentType);

  // Normalize non-JSON HTTP 401 / HTTP 429 responses into structured JSON-RPC errors
  if (!parsed && frame?.id !== undefined && frame?.id !== null) {
    if (res.status === 401) {
      parsed = {
        jsonrpc: "2.0",
        id: frame.id,
        error: {
          code: -32001,
          message: "Unauthorized: set ZAYRON_API_KEY (free $0 Discovery key at https://zayron-x.co/developers)",
        },
      };
    } else if (res.status === 429) {
      parsed = {
        jsonrpc: "2.0",
        id: frame.id,
        error: {
          code: -32029,
          message: "HTTP 429 MONTHLY_CREDIT_CAP_EXCEEDED or rate limit reached (see https://zayron-x.co/pricing)",
          data: { http_status: 429, code: "MONTHLY_CREDIT_CAP_EXCEEDED" },
        },
      };
    }
  }

  // Ensure JSON-RPC id correlation when upstream returns id: null on 401/429
  if (parsed && parsed.error && parsed.id === null && frame?.id !== undefined) {
    parsed = { ...parsed, id: frame.id };
  }

  return { status: res.status, frame: parsed, raw: text };
}

/**
 * Run the stdio bridge: read stdin line by line, forward each JSON-RPC frame,
 * and write each response frame as one stdout line.
 *
 * Unauthenticated discovery methods (`initialize`, `tools/list`, `ping`) are
 * allowed through even when `ZAYRON_API_KEY` is unset so MCP inspectors can
 * enumerate all 6 tools. Authenticated tool calls without a key receive the
 * upstream HTTP 401 Unauthorized JSON-RPC error cleanly.
 */
export async function runBridge(options) {
  const readLine = options.readLine;
  const writeLine = options.writeLine ?? ((line) => process.stdout.write(line));
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;

  if (!options.apiKey && options.strictAuth === true) {
    process.stderr.write("[zayron-mcp] missing API key: set ZAYRON_API_KEY or pass --api-key\n");
    return 2;
  }

  let buffer = "";
  const queue = [];
  let pumping = null;

  const pump = async () => {
    while (queue.length) {
      const frame = queue.shift();
      const isNotification = frame && typeof frame === "object" && frame.id === undefined && typeof frame.method === "string";
      try {
        const { frame: response } = await forwardFrame(frame, {
          url: options.url,
          apiKey: options.apiKey,
          fetchImpl,
        });
        if (response && !isNotification) {
          writeLine(`${JSON.stringify(response)}\n`);
        }
      } catch {
        if (!isNotification) {
          const hint = !options.apiKey && !PUBLIC_DISCOVERY_METHODS.has(frame?.method)
            ? " (ZAYRON_API_KEY not set)"
            : "";
          writeLine(
            `${JSON.stringify({
              jsonrpc: "2.0",
              id: frame?.id ?? null,
              error: { code: -32603, message: `Bridge upstream unavailable${hint}` },
            })}\n`
          );
        }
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
      // trailing non-JSON ignored
    }
  }

  if (pumping) await pumping;
  while (queue.length) await kick();
  return 0;
}
