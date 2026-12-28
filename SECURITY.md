# Security Policy

## Reporting a Vulnerability

Please report security vulnerabilities responsibly to **security@zayron-x.co** (see also `https://zayron-x.co/.well-known/security.txt`).

Do not open public GitHub issues for undisclosed vulnerabilities. Include reproduction steps, affected endpoint or package version, and impact details without submitting live customer credentials or third-party personal data.

## MCP Trust Boundary & Security Controls

Full OWASP/NSA-aligned MCP trust boundary documentation and honest assurance status disclosures are maintained at:

- **https://zayron-x.co/security** (`#mcp-trust-boundary`)

Summary of `@zayron-x/mcp` bridge guarantees:

- All 6 hosted MCP tools are strictly read-only (`readOnlyHint: true`) with zero arbitrary command execution or file writes.
- The stdio bridge never logs `ZAYRON_API_KEY`.
- Untrusted external strings are wrapped in `[UNTRUSTED_DATA] ... [/UNTRUSTED_DATA]` StateFence markers with control characters stripped.
- Authentication fails closed with `HTTP 401`; monthly credit caps enforce `HTTP 429 MONTHLY_CREDIT_CAP_EXCEEDED`.
