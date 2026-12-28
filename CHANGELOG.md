# Changelog

All notable changes to `@zayron-x/mcp` (client bridge & container image) are documented in this file.
Note: `@zayron-x/mcp` follows the `1.1.x` client bridge semver line independently of the ZAYRON-X Platform & REST API release line (`3.9.x`).

## [1.1.1] - 2026-12-28

### Changed
- Aligned `package.json`, `server.json`, and `README.md` metadata at `v1.1.1`.
- Added explicit **Release & Artifact Matrix** distinguishing Platform API (`v3.9.1`) from `@zayron-x/mcp` (`v1.1.1`).
- Added concise **Static-Only Triage** and **Cached Snapshots** scope disclosures matching `https://zayron-x.co/security` and `https://zayron-x.co/methodology`.

### Added
- Added `CHANGELOG.md`, `SECURITY.md`, and `.github/FUNDING.yml` for repository maintenance and transparency parity.

## [1.1.0] - 2026-12-22

### Changed
- Institutional copy cleanup removing internal backend tool references.
- Published official MCP Registry metadata (`co.zayron-x/mcp`) and Streamable HTTP + stdio bridge alignment.

## [1.0.0] - 2026-12-01

### Added
- Initial public release of the zero-dependency `@zayron-x/mcp` stdio bridge targeting `https://mcp.zayron-x.co/mcp`.
- Full support for all 6 read-only tools with `Authorization: Bearer zx_live_...` authentication and fail-closed `HTTP 401` / `HTTP 429 MONTHLY_CREDIT_CAP_EXCEEDED` semantics.
