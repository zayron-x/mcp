# @zayron-x/mcp

**Languages:** English | [Português (Brasil)](https://github.com/zayron-x/agent-playbooks-and-cti-feeds/blob/main/docs/i18n/README.pt-BR.md) | [Español](https://github.com/zayron-x/agent-playbooks-and-cti-feeds/blob/main/docs/i18n/README.es.md) | [Deutsch](https://github.com/zayron-x/agent-playbooks-and-cti-feeds/blob/main/docs/i18n/README.de.md) | [Français](https://github.com/zayron-x/agent-playbooks-and-cti-feeds/blob/main/docs/i18n/README.fr.md) | [简体中文](https://github.com/zayron-x/agent-playbooks-and-cti-feeds/blob/main/docs/i18n/README.zh-CN.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Streamable HTTP](https://img.shields.io/badge/transport-Streamable%20HTTP-blue)](https://mcp.zayron-x.co/mcp)
[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-co.zayron--x%2Fmcp-green)](https://registry.modelcontextprotocol.io/v0/servers?search=zayron)
[![Glama MCP Server](https://glama.ai/mcp/servers/@zayron-x/mcp/badges/score.svg)](https://glama.ai/mcp/servers/@zayron-x/mcp)

Remote Streamable HTTP **cybersecurity MCP server** and zero-dependency stdio bridge for **ZAYRON-X Cyber Threat Intelligence** (Release v3.9.1). Built as a **prompt-injection-safe threat intelligence** MCP server (`[UNTRUSTED_DATA]` StateFence) for **AI agent security**, **MCP supply chain security**, SOC vulnerability triage under `$50/month`, and MSSP commercial operations: deterministic **CISA BOD 26-04 SSVC triage**, **CISA KEV action gate** verdicts, **fake GitHub PoC detector** / **trojanized PoC verification** (**ChocoPoC defense** via `ZAYRON-X 0052 Fake-PoC`), **silent CVE advisory mutation tracker**, **OpenSSF malicious packages feed** correlation, and **ZAYRON-X Deterministic Static Malware Autopsy** for Claude Code, Cursor, Codex, Cline, Roo Code, and OpenCode.

- **Hosted Remote MCP (Streamable HTTP):** `https://mcp.zayron-x.co/mcp`
- **npm stdio bridge:** `npx -y @zayron-x/mcp`
- **GHCR container image:** `docker run --rm -i -e ZAYRON_API_KEY=zx_live_... ghcr.io/zayron-x/mcp:latest`
- **Official MCP Registry:** `co.zayron-x/mcp` (`v1.1.1`)
- **MCP Portal & Docs:** https://zayron-x.co/mcp · https://zayron-x.co/developers
- **Pricing:** https://zayron-x.co/pricing

## Release & Artifact Matrix

The ZAYRON-X Platform & REST API (`v3.9.x`) and the `@zayron-x/mcp` client bridge / container image (`v1.1.x`) follow independent semantic versioning lines:

| Component | Version | Distribution | Versioning Line |
|---|---|---|---|
| Platform & REST API | `v3.9.1` | `https://api.zayron-x.co/api/v1` | Platform release line (`3.9.x`) |
| Hosted Remote MCP Server | `v3.9.1` | `https://mcp.zayron-x.co/mcp` (Streamable HTTP) | Platform release line (`3.9.x`) |
| `@zayron-x/mcp` Bridge & Container | `v1.1.1` | `npm (@zayron-x/mcp)` · `ghcr.io/zayron-x/mcp` | MCP client bridge line (`1.1.x`) |

- **Static-Only Triage:** `autopsy_hash_static` performs deterministic static analysis on pre-analyzed hashes and dossier IDs only — no dynamic detonation sandbox executes in the request path, and static verdicts do not substitute for runtime detonation of environment-gated payloads.
- **Cached Snapshots:** `search_threat_intel` queries freshness-stamped cached snapshots (not unbounded live dark-web crawling) and returns explicit retrieval/snapshot timestamps.

## Install & Run

```sh
# Native Remote Streamable HTTP MCP (no local package required)
# Endpoint: https://mcp.zayron-x.co/mcp
# Header:   Authorization: Bearer zx_live_...

# Or via zero-dependency npm stdio bridge:
ZAYRON_API_KEY=zx_live_... npx -y @zayron-x/mcp
# or
npx -y @zayron-x/mcp --api-key zx_live_...

# Or via GitHub Container Registry (GHCR):
docker run --rm -i -e ZAYRON_API_KEY=zx_live_... ghcr.io/zayron-x/mcp:latest
```

- `initialize` and `tools/list` work without authentication (`HTTP 200`, `Cache-Control: private, no-store`) so MCP inspectors and clients can enumerate all 6 tools before configuring credentials.
- `tools/call` without a valid Bearer token returns `HTTP 401` with `WWW-Authenticate: Bearer resource_metadata="https://mcp.zayron-x.co/.well-known/oauth-protected-resource"`.
- Monthly credit exhaustion returns **`HTTP 429 MONTHLY_CREDIT_CAP_EXCEEDED`** cleanly as a structured JSON-RPC error. The bridge never logs `ZAYRON_API_KEY`.

## Exact Six MCP Tools

| Tool | Weight | Parameters | Deterministic Output |
|---|---:|---|---|
| `triage_cve_ssvc` | 3 credits | `cve_id` (required), `detail_level` | CISA SSVC v2.1 decision, CISA KEV action gate, KEV/EPSS exposure, Evidence Kernel verification; explicit `unknowns[]` when EPSS is absent |
| `verify_github_poc` | 3 credits | `cve_id` (required), `detail_level` | Fake GitHub PoC detector & trojanized PoC verification (`VERIFIED_EXPLOIT_CODE` / `UNVERIFIED_POC` / `SUSPECTED_FAKE_POC`), risk score, confidence, and evidence codes |
| `check_advisory_mutations` | 1 credit | `cve_id` (required), `detail_level` | Silent CVE advisory mutation tracker diff ledger windowed by tier (`7d` / `90d` / `365d`) |
| `autopsy_hash_static` | 5 credits | `id` or `sha256`, `detail_level` | ZAYRON-X Deterministic Static Malware Autopsy (multi-stage binary & package inspection, packer/obfuscation detection, behavioral capability extraction, malware lineage correlation, MITRE ATT&CK mapping, exportable YARA rules); Discovery locks full rules and raw C2 (`null`); Pro/Ops unlock full exportable YARA rules and C2 forensics |
| `zayron_project_alerts` | 1 credit | `project_id`, `limit`, `detail_level` | Monitored project alerts scoped to authenticated owner and tier project cap (`1` / `3` / `15`) |
| `search_threat_intel` | 1 credit | `query` (required), `limit`, `detail_level` | Bounded deterministic search over cached threat-intel snapshots |

### Agent Prompt-Injection & Provenance Safety

- Untrusted external strings (PoC READMEs, package metadata, binary strings) are fenced inside `[UNTRUSTED_DATA] ... [/UNTRUSTED_DATA]` StateFence markers with control characters stripped.
- All tools support `detail_level`: `verdict_only` (default, ~400 token cap) or `evidence` (~1500 token cap). Structured JSON payloads are never truncated mid-string.
- Every tool response includes an auditable **Evidence Receipt** (`sources[]`, `retrieved_at`, `coverage_status`, `unknowns[]`).

## Client Setup

### Claude Code Security MCP (Native Streamable HTTP)

```sh
claude mcp add --transport http zayron-x https://mcp.zayron-x.co/mcp \
  --header "Authorization: Bearer zx_live_..."
```

Or via stdio bridge:

```sh
ZAYRON_API_KEY=zx_live_... claude mcp add zayron-x -- npx -y @zayron-x/mcp
```

### Cursor Security MCP (`~/.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "zayron-x": {
      "url": "https://mcp.zayron-x.co/mcp",
      "headers": {
        "Authorization": "Bearer zx_live_..."
      }
    }
  }
}
```

### Codex / Claude Desktop / Cline / Roo Code / VS Code (stdio bridge)

```json
{
  "mcpServers": {
    "zayron-x": {
      "command": "npx",
      "args": ["-y", "@zayron-x/mcp"],
      "env": {
        "ZAYRON_API_KEY": "zx_live_..."
      }
    }
  }
}
```

## Pricing & Tier Limits (Release v3.9.1)

Affordable cyber threat intelligence API and **threat intelligence MCP server** designed for SOC vulnerability triage under `$50/month` and **MSSP threat intelligence with commercial license**:

| Feature | Discovery (`$0`) | Pro (`$19/mo`) | Ops (`$39/mo`) |
|---|---:|---:|---:|
| Monitored projects | 1 | 3 | 15 |
| Tracked platforms | 5 | 25 | 150 |
| Monthly credits | 100 / mo | 3,000 / mo | 15,000 / mo |
| Rate limit | 30 req/min | 300 req/min | 1,200 req/min |
| Advisory mutation history | 7d | 90d | 365d |
| API key / alerts | 1 revocable API key | Real-time Email + Telegram + Slack + Discord | Signed HMAC Webhooks |
| Forensics & feeds | Core verdicts (full exportable YARA rules / raw C2 locked) | Full Fake-PoC + exportable YARA rules & C2 forensics | Automated Firewall EDL IP/domain feed + IOC Feeds + STIX 2.1 + Bulk 25 + Commercial License |
| Credit cap response | `HTTP 429 MONTHLY_CREDIT_CAP_EXCEEDED` | `HTTP 429 MONTHLY_CREDIT_CAP_EXCEEDED` | `HTTP 429 MONTHLY_CREDIT_CAP_EXCEEDED` |

## Regional Compliance & Playbooks

See [`zayron-x/agent-playbooks-and-cti-feeds`](https://github.com/zayron-x/agent-playbooks-and-cti-feeds) for copy-paste `.cursorrules`, `CLAUDE.md`, `AGENTS.md`, Wazuh CVE enrichment, n8n threat intelligence workflows, and regional compliance playbooks covering **CISA BOD 26-04 / MS-ISAC / Canada CCCS**, **EU NIS2 24h / EU CRA ENISA EUVD**, **India CERT-In 6-hour reporting MSSP**, and **Brazil LGPD / CERT.br / GCC NCA ECC / ACSC Essential Eight**.

## Commercial-Safe Data Provenance

ZAYRON-X ingests and correlates strictly commercial-clean sources: **CISA KEV**, **CVE List v5**, **GHSA**, **OpenSSF Malicious Packages**, **MSRC**, **CERT-EU**, **Red Hat**, and **ZAYRON-X 0052 Fake-PoC**. Non-commercial community-restricted feeds are excluded. Full attributions: https://zayron-x.co/legal/attributions.

## Official Channels

- Website: https://zayron-x.co
- MCP Hub: https://zayron-x.co/mcp
- Developer Docs: https://zayron-x.co/developers
- Pricing: https://zayron-x.co/pricing
- Methodology: https://zayron-x.co/methodology
- Glama Connector: https://glama.ai/mcp/connectors/co.zayron-x/mcp
- Glama Server: https://glama.ai/mcp/servers/@zayron-x/mcp
- GitHub Org: https://github.com/zayron-x
- Telegram: https://t.me/zayronxai
- Bluesky: https://bsky.app/profile/zayron-x.co
- X: https://x.com/zayron_x
