import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_MCP_URL, forwardFrame, parseBridgeArgs, runBridge } from "../src/bridge.mjs";

test("parseBridgeArgs reads CLI flags and defaults", () => {
  const parsed = parseBridgeArgs(["--api-key", "zx_live_demo", "--url=https://example.test/mcp"]);
  assert.equal(parsed.apiKey, "zx_live_demo");
  assert.equal(parsed.url, "https://example.test/mcp");
  assert.equal(DEFAULT_MCP_URL, "https://mcp.zayron-x.co/mcp");
});

test("forwardFrame omits Authorization when apiKey is empty and sends Streamable HTTP Accept header", async () => {
  let seenHeaders = null;
  const mockFetch = async (_url, init) => {
    seenHeaders = init.headers;
    return {
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      text: async () => JSON.stringify({ jsonrpc: "2.0", id: 1, result: { tools: [] } }),
    };
  };
  const res = await forwardFrame({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }, {
    url: DEFAULT_MCP_URL,
    apiKey: "",
    fetchImpl: mockFetch,
  });
  assert.equal(res.status, 200);
  assert.equal(seenHeaders.Authorization, undefined);
  assert.equal(seenHeaders.Accept, "application/json, text/event-stream");
});

test("forwardFrame normalizes HTTP 429 MONTHLY_CREDIT_CAP_EXCEEDED and preserves JSON-RPC id", async () => {
  const mockFetch = async () => ({
    status: 429,
    headers: new Headers({ "content-type": "text/plain" }),
    text: async () => "MONTHLY_CREDIT_CAP_EXCEEDED",
  });
  const res = await forwardFrame(
    { jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "triage_cve_ssvc" } },
    { url: DEFAULT_MCP_URL, apiKey: "zx_live_demo", fetchImpl: mockFetch }
  );
  assert.equal(res.status, 429);
  assert.equal(res.frame.id, 7);
  assert.equal(res.frame.error.code, -32029);
  assert.match(res.frame.error.message, /MONTHLY_CREDIT_CAP_EXCEEDED/);
});

test("runBridge allows unauthenticated tools/list discovery for MCP inspectors", async () => {
  const out = [];
  const lines = [JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }) + "\n"];
  const code = await runBridge({
    url: DEFAULT_MCP_URL,
    apiKey: "",
    readLine: async function* () {
      for (const l of lines) yield l;
    },
    writeLine: (s) => out.push(s),
    fetchImpl: async () => ({
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      text: async () => JSON.stringify({ jsonrpc: "2.0", id: 1, result: { tools: [{ name: "triage_cve_ssvc" }] } }),
    }),
  });
  assert.equal(code, 0);
  assert.equal(out.length, 1);
  assert.equal(JSON.parse(out[0]).result.tools[0].name, "triage_cve_ssvc");
});

test("forwardFrame omits fake placeholder ZAYRON_API_KEY on public discovery methods but sends Bearer on tools/call", async () => {
  const seen = [];
  const mockFetch = async (_url, init) => {
    const body = JSON.parse(init.body);
    seen.push({ method: body.method, auth: init.headers.Authorization ?? null });
    return {
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      text: async () => JSON.stringify({ jsonrpc: "2.0", id: body.id ?? 1, result: { ok: true } }),
    };
  };

  for (const method of ["initialize", "notifications/initialized", "tools/list", "ping"]) {
    const res = await forwardFrame(
      { jsonrpc: "2.0", id: 10, method, params: {} },
      { url: DEFAULT_MCP_URL, apiKey: "zx_live_fake_placeholder", fetchImpl: mockFetch }
    );
    assert.equal(res.status, 200);
  }

  const callRes = await forwardFrame(
    { jsonrpc: "2.0", id: 11, method: "tools/call", params: { name: "triage_cve_ssvc", arguments: { cve_id: "CVE-2026-111497" } } },
    { url: DEFAULT_MCP_URL, apiKey: "zx_live_fake_placeholder", fetchImpl: mockFetch }
  );
  assert.equal(callRes.status, 200);

  for (const row of seen.slice(0, 4)) {
    assert.equal(row.auth, null, `Expected no Authorization header on ${row.method}`);
  }
  assert.equal(seen[4].method, "tools/call");
  assert.equal(seen[4].auth, "Bearer zx_live_fake_placeholder");
});
