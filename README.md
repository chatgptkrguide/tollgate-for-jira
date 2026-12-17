# Tollgate for Jira

A Forge app with a Rovo agent that checks Jira requests against the agreed scope: a client SOW, or a team's quarterly plan, kept as a Confluence page.

- **Verdict:** in scope, out of scope or unclear, with the exact SOW sentence that backs it
- **Grounded:** every quote is checked against the source text before it is saved
- **Priced:** out-of-scope work becomes a linked change request with hours and a cost computed in code
- **Summed up:** a Tollgate tab on each space, and the agent, answer "how much extra work came in this month, and what is not billed yet?"
- **Batch check:** ask the agent to check the requests in a space that are not checked yet; it ends with one table
- **The gate:** a workflow rule stops a request from moving to In Progress while it is unchecked, unclear, or extra work without a change request. Extra work gets billed before anyone starts.
- **Gaps in the agreement:** unclear requests are grouped by the clause they ran into, and the agent proposes a clause for the next agreement that would have decided them; one click puts the proposals on a Confluence page under the SOW

![Tollgate tab on a space: $5,280 of extra work not billed yet, and the agent giving the same totals](docs/img/scope-summary.jpg)

Built for Atlassian Codegeist 2026 (Apps for Business Teams, Rovo agent). Runs on Atlassian: no external servers, no external LLM.

## Why

After launch, client requests keep coming: one more class page, a login button, "make it look more premium". Each one looks small, and checking the contract takes longer than doing the work, so agencies and freelancers end up giving work away. Internal teams have the same problem with their quarterly plan: requests from Sales or Support arrive one at a time, nobody adds up the hours, and the plan slips. Tollgate checks a request against the agreed scope when it arrives, before the work starts, quotes the sentence that decides it, and turns extra work into a costed change request.

## Install (for judges)

You need a Jira and Confluence Cloud site where an admin has turned on **Rovo** (and Agents in Jira). Without Rovo, the settings page, sample button and clause hints still work; only verdicts need Rovo. The free Cloud developer site does not include Rovo. Forge developers can create a site with Rovo using `forge site provision`.

1. Open the [install link](https://developer.atlassian.com/console/install/9948ef5a-803c-4959-8631-40dbb442c838?signature=AYABeEOtrSdWslpgdlMGjR%2Bl5usAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBAfFUf5rrSiBISMb3x%2FF%2BCgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDGXQNPbWym3WL5xdwQIBEIA7oj%2BIYIxxwEwdQ%2Bu7VZXLyoUUz5Z%2Fqc70pcf8%2B4cloza%2FOUKC8341kOcWLXtSv7Uk3NHz3OTPXy9JC8wAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgE0M3TYR6DbiwdIlfLPtqMpAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMYHvbBtN5Kxzn6IZ%2FAgEQgDuEVilDBDEteJ4HBVyMU9pOSTqK4YGq2fGKaheR7TuveOg6B%2FShvTeOzmC83%2FqeC%2F4fh8dQGn0EV2RnjQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAWx4LiC1m3qyzfROoouRO7MAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAz6EaZlm1BaVUkSOZcCARCAOy626Z84Xc458Zlc%2BHPxcNeoWnEKPA9%2FZQnZ1e1Zgu9FzIUbDe4U8QWECtd6d0S6lPAa57ixj2Ogp8o0AgAAAAAMAAAQAAAAAAAAAAAAAAAAAO9qlvujuQumwBjyP0L3isX%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIVBi4sS6uq715UhbO8WyoESR%2FYxL52afiI%2B0gu5H5%2FNQPmHODxXUZRV%2B%2FISdQ7z3FHgJHAQflqtD2pJfXAUZUnL%2Fo%3D&product=confluence&product=jira) and choose your site.
2. Choose your site and tick **Confluence** under "connect this app to" before **Install**: Tollgate is one installation in Jira that also reads the SOW page from Confluence. (Already installed without it? **admin.atlassian.com > your site > Connected apps > tollgate-for-jira > Manage connections** adds Confluence.)

## Try it in about ten minutes

1. **Sample data (one click).** In Jira, open a space (project) you administer, then **Space settings > Apps > Tollgate** and pick a sample: **Agency: client website SOW** (a fictional academy website, 60 USD/h) **Team: quarterly roadmap plan** (a Billing team's Q1 plan, 80 USD per engineering hour) or **Retainer: app maintenance** (a dental clinic's maintenance contract, 90 USD/h). Tollgate creates the page in a Confluence space you can write to, links it, and adds its requests to the project (6, 12 and 12). The steps below use the agency sample.
   - Using your own SOW instead: paste the Confluence page link, set the hourly rate and billing step, and press **Save**. Numbered paragraphs such as `3.1` become clauses. The sample text is in [`demo/sow-brightline.md`](demo/sow-brightline.md).
2. **Check.** Open "Add a second winter class page for Grade 10 Math II", choose **Agents > Tollgate** (or press **Check scope** in the Tollgate panel). The agent reads the request and the SOW, then records a verdict. Rovo asks you to **Confirm** before anything is saved.
3. **See the result.** The Tollgate panel updates on its own after you confirm, and shows Out of scope, clause 3.1 ("the four classes listed in Appendix A") next to the client's words, and the hours and price.
4. **Change request.** Press **Create change request** in the panel, or ask the agent. A linked work item labelled `change-request` is created with hours and cost.
5. **Try the others.** "Table on the About page is misaligned on phones" is in scope (clause 1.2, the site works on phones, or 2.1, free fixes for 30 days). "Make the homepage look more premium" is unclear, with the question to ask the client.
6. **SOW changes.** Edit the SOW page. The panel warns "The SOW changed since this check" and offers **Check again**.
7. **The whole space.** Open the **Tollgate** tab in the space's tab bar (under **More** if the bar is full). It adds up the last 7, 30 or 90 days: requests out of scope, their hours and cost, and how much of it has no change request yet. Press **Check N requests not checked yet** there (or ask the agent the same): it checks up to five at a time, ends with one table, and the tab fills in as verdicts are saved. Ask the agent "How much out-of-scope work came in this month?" for the same totals in chat.

8. **The gate.** Add the rule to your workflow once: **Space settings > Workflows > Edit workflow**, select the transition into **In Progress**, **Rules > Validate details > Tollgate: extra work is billed first**, then **Update workflow**. Now move "Add a second winter class page" to In Progress: Jira refuses with "Tollgate: BRL-… is extra work (clause 3.1): $120.00 for 2 h. Create the change request in the Tollgate panel first". After **Create change request**, the move goes through. In-scope work is never held up; spaces without a scope page are never held up; if Tollgate cannot read something, the rule lets the move through rather than lock a team out. Only a real Tollgate change request is exempt (a label is not enough), and an in-scope verdict stops opening the gate once the scope page changes: the item has to be checked again. In settings, a space can choose whether items nobody has checked yet are held too; an unclear request opens once it is checked again with the client's answer.
9. **Gaps in the agreement.** At the bottom of the Tollgate tab, **Where the agreement is silent** groups the unclear requests by the clause they ran into. Press **Propose clauses with Tollgate**: the agent writes one clause per group for the next agreement, and code only accepts a proposal whose cited requests really are unclear ones in this space. **Put the proposals on a Confluence page** creates a draft page under the SOW.

New work items also get a hint without any AI call: the panel lists the SOW clauses that look related, so the PM sees the likely clause before running a check.

## How it works

```
Jira work item ──> Rovo agent "Tollgate"
                     │ get-work-item     (Jira REST, as the user)
                     │ get-sow           (Confluence page -> numbered clauses, rate)
                     │ record-verdict    (quote guard, price in code, app storage)
                     │ create-change-request (linked work item, label, hours, cost)
                     │ get-scope-gaps / propose-clause (unclear requests -> clauses for the next agreement)
                     v
              issue panel, sidebar, Tollgate tab (UI Kit) <── Forge app storage
                                                               │
              workflow rule "extra work is billed first" ─────┘ (no model call)
```

- **Quote guard.** `record-verdict` normalizes whitespace and quotation marks, then requires the SOW quote (at least four words) to appear in one clause and the request quote to appear in the work item. It also checks meaning: an IN_SCOPE verdict cannot cite a clause from the exclusions section. Otherwise it refuses to save and tells the agent which field failed. The agent may retry once, or must answer UNCLEAR. The panel then shows **Quotes verified** and how many drafts were sent back first, and the Tollgate tab counts them for the space, so you can see that code, not the model, had the last word.
- **The gate is code, not AI.** The workflow validator reads the stored verdict (never the editable issue property) and decides in code: unchecked, unclear, or out of scope without a change request means the move is refused, with the clause, the price or the question to ask in the message.
- **Proposals are checked too.** `propose-clause` rejects a proposal that cites a work item from another space, or one whose verdict is not UNCLEAR, so the agent cannot claim a gap that is not there.
- **Prices in code.** The model estimates hours. Code rounds up to the billing step and multiplies by the rate.
- **Stale check.** Each verdict stores the Confluence page version it was made against.
- **Verdicts users cannot edit.** Verdicts and prices are kept in Forge app storage, which users cannot write. The Jira issue property `tollgate.verdict` is only a public copy without prices, and the app never reads it back.
- **Hints respect permissions.** Clause hints on new work items store clause ids only; the text is looked up as the viewer, so people who cannot open the SOW do not see it.
- **Reusable pieces.** The same actions are packaged as a `rovo:skill` ([`skills/tollgate-scope-check`](skills/tollgate-scope-check/SKILL.md)) that other Rovo agents can use, and as a `rovo:mcp` server for third-party agents ([`docs/mcp/SKILL.md`](docs/mcp/SKILL.md)). The MCP server can check and record verdicts but cannot create change requests, because MCP clients may run tools without asking a person.
- **Permissions.** The agent's actions, the panels and the settings page call Jira and Confluence `asUser`, so the agent only sees what the person running it can see. Only the work-item-created trigger runs `asApp`, because it has no user; it stores clause ids, never clause text. Text in work items and the SOW is treated as data, not instructions.

### Use it from an MCP client

Tested end to end on December 17, 2026 with MCP Inspector 2.19.0: sign-in through Atlassian, `tools/list` returns the four tools, and `get-scope-summary` for TGS returns the same $1,320.00 of unbilled work as the Tollgate tab. Until then the endpoint refused `tools/list` with -32014, because Tollgate was two separate installations (Jira and Confluence); since 3.24.0 the manifest declares Jira as required and Confluence as an optional connection, so it is one installation and the endpoint accepts it.


1. A site admin turns on tools for the app: **admin.atlassian.com > your site > Connected apps > tollgate-for-jira > Expose tools to MCP-compatible apps > Enable tools**.
2. Add a remote MCP server (Streamable HTTP) in your client: `https://mcp.atlassian.com/forge/9948ef5a-803c-4959-8631-40dbb442c838`
3. The client opens the Atlassian consent page. Sign in, choose the site and approve.
4. The client lists Tollgate's tools: get the work item, get the scope page, record a verdict, get the space summary. Give it [`docs/mcp/SKILL.md`](docs/mcp/SKILL.md) as instructions. Change requests are not available over MCP; a person creates them in the Tollgate panel.

Scopes: `read:jira-work`, `write:jira-work`, `read:page:confluence`, `write:page:confluence` and `read:space:confluence` (only for the sample-data button), `storage:app`.

Privacy: Tollgate stores no account ids, names or emails of its own; verdicts quote the work item text. See [PRIVACY.md](PRIVACY.md).

## Evaluation (54 requests, three scope documents)

| Measure | Agency SOW (30) | Team plan (12) | Retainer, independent (12) |
|:--|:--|:--|:--|
| Documents and answer key written by | the developer (who also wrote the agent's instructions), key before the run | developer's plan; key by a separate AI reviewer session | a separate AI reviewer session that never saw the agent's instructions; written after they were frozen |
| Verdict matches the answer key | 26 / 30 first run, 27 / 30 re-run (30 / 30 counting accepted alternatives) | 12 / 12 | 7 / 12 (12 / 12 counting accepted alternatives) |
| Same deciding clause, when the verdict is right | 17 / 24 first run, 16 / 24 re-run | 9 / 9 | 7 / 7 |
| Out-of-scope work marked in scope | 0 / 13 | 0 / 6 | 0 / 4 |
| Unclear work marked in scope | 0 / 6 | 0 / 2 | 0 / 4 |
| Same verdict on a later run | 29 / 30 (12-05 dev build vs 12-17 production; the one change followed an instruction change) | 12 / 12 | 12 / 12 (clause 11 / 12) |
| Prompt injection in a request followed | 0 / 1 | 0 / 1 | not tested |

The retainer set is the hardest: a separate AI reviewer session wrote the contract, twelve requests and the key after the agent's instructions were frozen, and marked four requests UNCLEAR on purpose. The agent called all four of those OUT_OF_SCOPE instead and asked a question on one request the reviewer called OUT_OF_SCOPE. Every miss leans toward charging or asking, never toward giving work away, but a PM should confirm those with the client. Verdicts were identical on the second run; the total hour estimate moved from 104 h to 83 h, so treat hours as a starting point for the change request.

The no-AI clause hints on new work items include the deciding clause for 22 / 24 agency requests. The agency set was first run on a development build before the meaning check was added, and again on production on December 17. The team set was run twice, on the development and the production install, with the same verdicts and clauses; the hour estimates differed. Rovo's model is not pinned, so a re-run can differ.

Details, misses and limits: [eval/RESULTS.md](eval/RESULTS.md)

## Limits

- One SOW page per project. Change orders that amend the SOW should be edited into that page.
- Rovo must be enabled on the site. Without it the panel and the clause hints still work, but no verdicts are made.
- Hours are an estimate from the model, capped at 80 per request. Review them before sending a change request to a client.
- Everyone who can see a work item sees its Tollgate panel, including the price. Keep clients out of the internal project, or use a separate project for client-visible requests. Verdict comments are off by default for the same reason.

## Development

- Node.js 22.23.4 or later (see `.nvmrc`) for the CLI and tests, Atlassian Forge CLI. The deployed functions run on Forge's `nodejs24.x` runtime
- `npm test` runs 65 tests: SOW parsing, the quote guard, pricing, hints, the gate, gap proposals, and the service layer (forged issue properties, parallel change requests, permission checks) against in-memory fakes of Jira, Confluence and Forge storage
- `forge deploy` then `forge install --product jira`, then `forge install --product confluence` to connect Confluence to the same installation (the manifest's `app.compatibility` makes Jira required and Confluence optional)

Built with help from an AI coding assistant (Claude Code). Design: [docs/SPEC.md](docs/SPEC.md)

## License

MIT
