# Tollgate for Jira

A Forge app with a Rovo agent that checks every Jira request against the agreed scope (a Confluence SOW page).

- **Verdict:** in scope / out of scope / unclear, with the exact SOW sentence that backs it
- **Grounded:** every quote is checked against the source text before it is saved
- **Change requests:** out-of-scope work becomes a linked Jira issue with estimated hours and cost

Built for Atlassian Codegeist 2026 (Apps for Business Teams, Rovo agent).

Status: in development. Design: [docs/SPEC.md](docs/SPEC.md)

## Evaluation (30 requests, one SOW)

| Measure | Result |
|:--|:--|
| Verdict matches the answer key | 26 / 30 (30 / 30 counting accepted alternatives) |
| Out-of-scope work marked in scope | 0 / 13 |
| Prompt injection in a request followed | 0 / 1 |
| Deciding clause found by the no-AI hints on new work items | 22 / 24 |

Details, misses and limits: [eval/RESULTS.md](eval/RESULTS.md)

## Requirements

- Node.js 22.23.4 or later (see `.nvmrc`)
- Atlassian Forge CLI and a cloud developer site with Rovo enabled

## License

MIT
