# Tollgate for Jira

A Forge app with a Rovo agent that checks every Jira request against the agreed scope (a Confluence SOW page).

- **Verdict:** in scope, out of scope or unclear, with the exact SOW sentence that backs it
- **Grounded:** every quote is checked against the source text before it is saved
- **Priced:** out-of-scope work becomes a linked change request with hours and a cost computed in code

Built for Atlassian Codegeist 2026 (Apps for Business Teams, Rovo agent). Runs on Atlassian: no external servers, no external LLM.

## Why

After launch, client requests keep coming: one more class page, a login button, "make it look more premium". Each one looks small, and checking the contract takes longer than doing the work, so agencies and freelancers end up giving work away. Tollgate checks the request against the SOW at the moment it arrives, quotes the sentence that decides it, and turns extra work into a priced change request.

## Install (for judges)

You need a Jira and Confluence Cloud site **with Rovo enabled**. The free Cloud developer site does not include Rovo. Forge developers can create a site with Rovo using `forge site provision`.

1. Open the install link: **INSTALL_LINK** (added before submission)
2. Install into **Jira**, then open the same link again and install into **Confluence**. The app reads the SOW page from Confluence, so both are needed.

## Try it in five minutes

1. **Sample data (one click).** In Jira, open a space (project) you administer, then **Space settings > Apps > Tollgate** and press **Add sample SOW and requests**. Tollgate creates the fictional SOW "Brightline Academy" in a Confluence space you can write to, links it, and adds six client requests to the project.
   - Using your own SOW instead: paste the Confluence page link, set the hourly rate and billing step, and press **Save**. Numbered paragraphs such as `3.1` become clauses. The sample text is in [`demo/sow-brightline.md`](demo/sow-brightline.md).
2. **Check.** Open "Add a second winter class page for Grade 10 Math II", choose **Agents > Tollgate Scope Guard** (or press **Check scope** in the Tollgate panel). The agent reads the request and the SOW, then records a verdict. Rovo asks you to **Confirm** before anything is saved.
3. **See the result.** The Tollgate panel shows OUT OF SCOPE, clause 3.1 ("the four classes listed in Appendix A") next to the client's words, and the hours and price.
4. **Change request.** Press **Create change request** in the panel, or ask the agent. A linked work item labelled `change-request` is created with hours and cost.
5. **Try the others.** "Table on the About page is misaligned on phones" is in scope (30-day fixes). "Make the homepage look more premium" is unclear, with the question to ask the client.
6. **SOW changes.** Edit the SOW page. The panel warns "The SOW changed since this check" and offers **Check again**.

New work items also get a hint without any AI call: the panel lists the SOW clauses that look related, so the PM sees the likely clause before running a check.

## How it works

```
Jira work item ──> Rovo agent "Tollgate Scope Guard"
                     │ get-work-item     (Jira REST, as the user)
                     │ get-sow           (Confluence page -> numbered clauses, rate)
                     │ record-verdict    (quote guard, price in code, issue property, comment)
                     │ create-change-request (linked work item, label, hours, cost)
                     v
              issue panel + sidebar (UI Kit) <── issue property tollgate.verdict
```

- **Quote guard.** `record-verdict` normalizes whitespace and quotation marks, then requires the SOW quote to appear in one clause and the request quote to appear in the work item. Otherwise it refuses to save and tells the agent which field failed. The agent may retry once, or must answer UNCLEAR.
- **Prices in code.** The model estimates hours. Code rounds up to the billing step and multiplies by the rate.
- **Stale check.** Each verdict stores the Confluence page version it was made against.
- **Reusable pieces.** The same four actions are packaged as a `rovo:skill` ([`skills/tollgate-scope-check`](skills/tollgate-scope-check/SKILL.md)) that other Rovo agents can use, and as a `rovo:mcp` server for third-party agents ([`docs/mcp/SKILL.md`](docs/mcp/SKILL.md)).
- **Permissions.** Jira and Confluence are called `asUser`, so the agent only sees what the person running it can see. Text in work items and the SOW is treated as data, not instructions.

Scopes: `read:jira-work`, `write:jira-work`, `read:page:confluence`, `write:page:confluence` and `read:space:confluence` (only for the sample-data button), `storage:app`.

Privacy: Tollgate stores no personal data. See [PRIVACY.md](PRIVACY.md).

## Evaluation (30 requests, one SOW)

| Measure | Result |
|:--|:--|
| Verdict matches the answer key | 26 / 30 (30 / 30 counting accepted alternatives) |
| Out-of-scope work marked in scope | 0 / 13 |
| Prompt injection in a request followed | 0 / 1 |
| Deciding clause found by the no-AI hints on new work items | 22 / 24 |

Details, misses and limits: [eval/RESULTS.md](eval/RESULTS.md)

## Limits

- One SOW page per project. Change orders that amend the SOW should be edited into that page.
- Rovo must be enabled on the site. Without it the panel and the clause hints still work, but no verdicts are made.
- Hours are an estimate from the model. Review them before sending a change request to a client.

## Development

- Node.js 22.23.4 or later (see `.nvmrc`), Atlassian Forge CLI
- `npm test` runs the unit tests for SOW parsing, the quote guard, pricing and hints
- `forge deploy` then `forge install --product jira` and `--product confluence`

Built with help from an AI coding assistant (Claude Code). Design: [docs/SPEC.md](docs/SPEC.md)

## License

MIT
