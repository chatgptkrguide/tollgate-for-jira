# Tollgate for Jira

A Forge app with a Rovo agent that checks every Jira request against the agreed scope (a Confluence SOW page).

- **Verdict:** in scope / out of scope / unclear, with the exact SOW sentence that backs it
- **Grounded:** every quote is checked against the source text before it is saved
- **Change requests:** out-of-scope work becomes a linked Jira issue with estimated hours and cost

Built for Atlassian Codegeist 2026 (Apps for Business Teams, Rovo agent).

Status: in development. Design: [docs/SPEC.md](docs/SPEC.md)

## Requirements

- Node.js 22.23.4 or later (see `.nvmrc`)
- Atlassian Forge CLI and a cloud developer site with Rovo enabled

## License

MIT
