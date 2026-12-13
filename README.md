# @zayron-x/mcp

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Streamable HTTP](https://img.shields.io/badge/transport-Streamable%20HTTP-blue)](https://mcp.zayron-x.co/mcp)
[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-co.zayron--x%2Fmcp-green)](https://registry.modelcontextprotocol.io)

Thin stdio bridge and hosted remote MCP server for ZAYRON-X Cyber Threat Intelligence. Provides CISA SSVC v2.1 CVE triage, fake GitHub PoC forensics, and a six-tool static malware autopsy. Zero runtime dependencies.

- Hosted Remote MCP (Streamable HTTP): `https://mcp.zayron-x.co/mcp`
- npm stdio bridge: `npx -y @zayron-x/mcp`
- MCP Registry name: `co.zayron-x/mcp`
- Developers: https://zayron-x.co/developers
- Pricing: https://zayron-x.co/pricing

## Install and Run

```sh
ZAYRON_API_KEY=zx_live_... npx -y @zayron-x/mcp
# or
npx -y @zayron-x/mcp --api-key zx_live_...
```

Config: `ZAYRON_MCP_URL` (default `https://mcp.zayron-x.co/mcp`), `ZAYRON_API_KEY` or `--api-key`. `401` and `CREDIT_CAP_EXCEEDED` pass through unchanged. The bridge never logs the API key.

## Six MCP Tools

| Tool | Credits | Parameters | Deterministic Output Guarantees |
|---|---|---|---|
| `triage_cve_ssvc` | 3 | `cve_id` (required), `detail_level` | SSVC decision, Action Gate, KEV/EPSS, rust kernel proof; unknowns listed when EPSS missing |
| `verify_github_poc` | 3 | `cve_id` (required), `detail_level` | Verdict (`VERIFIED_EXPLOIT_CODE` / `UNVERIFIED_POC` / `SUSPECTED_FAKE_POC`), risk score, confidence, evidence codes |
| `check_advisory_mutations` | 1 | `cve_id` (required), `detail_level` | Mutation count in tier window (7d / 90d / 365d); empty window returns `unknowns: ["no mutations in window"]` |
| `autopsy_hash_static` | 5 | `id` or `sha256`, `detail_level` | Family, MITRE ATT&CK, YARA-X preview; free tier locks `full_rule` and raw indicators (`null`); insufficient signal returns `INSUFFICIENT_UNIQUE_INDICATORS` |
| `zayron_project_alerts` | 1 | `project_id`, `limit` (1-50), `detail_level` | Alerts scoped to the authenticated owner and tier project cap (1 / 3 / 15) |
| `search_threat_intel` | 1 | `query` (required), `limit` (1-25), `detail_level` | Bounded search over cached snapshots only; empty snapshot returns `hits: []` with `unknowns: ["no matches in cached snapshots"]` |

All tools support `detail_level`: `verdict_only` (default, text capped at ~400 tokens) or `evidence` (text capped at ~1500 tokens). Structured content is never truncated mid-string. Untrusted strings are wrapped in `[UNTRUSTED_DATA] ... [/UNTRUSTED_DATA]` and control characters are stripped. Every result carries a provenance receipt: `sources[]`, `retrieved_at`, `coverage_status`, `unknowns[]`.

## Client Setup

### Claude Code

```sh
claude mcp add zayron-x -- npx -y @zayron-x/mcp
```

Set `ZAYRON_API_KEY` in your environment before launching.

### Cursor

Add to `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "zayron-x": {
      "command": "npx",
      "args": ["-y", "@zayron-x/mcp"],
      "env": { "ZAYRON_API_KEY": "zx_live_..." }
    }
  }
}
```

### VS Code / GitHub Copilot

Add to `.vscode/mcp.json`:

```json
{
  "servers": {
    "zayron-x": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@zayron-x/mcp"],
      "env": { "ZAYRON_API_KEY": "zx_live_..." }
    }
  }
}
```

### Windsurf / Cline

Use the stdio command `npx -y @zayron-x/mcp` with `ZAYRON_API_KEY` set in the environment.

### Claude Desktop

Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "zayron-x": {
      "command": "npx",
      "args": ["-y", "@zayron-x/mcp"],
      "env": { "ZAYRON_API_KEY": "zx_live_..." }
    }
  }
}
```

### Hosted Remote MCP (Streamable HTTP)

Point any Streamable HTTP client at `https://mcp.zayron-x.co/mcp` with `Authorization: Bearer zx_live_...`.

## Scripted JSON-RPC Examples

### curl

```sh
curl -s -X POST https://mcp.zayron-x.co/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json' \
  -H 'Authorization: Bearer zx_live_...' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"triage_cve_ssvc","arguments":{"cve_id":"CVE-2024-3094","detail_level":"verdict_only"}}}'
```

### Python (httpx)

```python
import httpx
r = httpx.post(
    "https://mcp.zayron-x.co/mcp",
    headers={"Authorization": "Bearer zx_live_...", "Content-Type": "application/json", "Accept": "application/json"},
    json={"jsonrpc": "2.0", "id": 1, "method": "tools/call",
          "params": {"name": "triage_cve_ssvc", "arguments": {"cve_id": "CVE-2024-3094", "detail_level": "verdict_only"}}},
)
print(r.json())
```

### Node / TypeScript (fetch)

```ts
const res = await fetch("https://mcp.zayron-x.co/mcp", {
  method: "POST",
  headers: { "Content-Type": "application/json", "Accept": "application/json", "Authorization": "Bearer zx_live_..." },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call",
    params: { name: "triage_cve_ssvc", arguments: { cve_id: "CVE-2024-3094", detail_level: "verdict_only" } } }),
});
console.log(await res.json());
```

## Commercial Licensing and Data Hygiene

- Hosted service pricing: `$0 Discovery / $19 Pro / $39 Ops` (see https://zayron-x.co/pricing).
- Commercial-clean data only: zero non-commercial community-only feeds.
- Full terms, attributions, and comparison pages: https://zayron-x.co/developers, https://zayron-x.co/legal/attributions, https://zayron-x.co/compare/vuldb, https://zayron-x.co/compare/vulners, https://zayron-x.co/compare/opencti, https://zayron-x.co/compare/virustotal.
- Bridge source is MIT licensed; hosted service terms apply to API access.

## Official Channels & Live Signals

| Channel | URL |
|---|---|
| Website | https://zayron-x.co |
| Docs | https://zayron-x.co/developers |
| Pricing | https://zayron-x.co/pricing |
| X | https://x.com/zayron_x |
| Telegram | https://t.me/zayronxai |
| Bluesky | https://bsky.app/profile/zayron-x.co |
| LinkedIn | https://www.linkedin.com/company/zayron-x |
| Comparisons | https://zayron-x.co/compare/vuldb, https://zayron-x.co/compare/vulners, https://zayron-x.co/compare/opencti, https://zayron-x.co/compare/virustotal |

## Links

- Developers: https://zayron-x.co/developers
- Pricing: https://zayron-x.co/pricing
- Exploit intelligence: https://zayron-x.co/intelligence/exploits
- Malware intelligence: https://zayron-x.co/intelligence/malware
- Legal attributions: https://zayron-x.co/legal/attributions