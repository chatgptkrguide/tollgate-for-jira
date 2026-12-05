# Devpost submission text (draft)

**Name:** Tollgate for Jira
**Tagline:** Every request gets a scope verdict with the sentence that backs it, and extra work gets a price.
**Category:** Apps for Business Teams. Bonus: Best Rovo Agent. (Add Best MCP App only after the MCP client demo in `docs/mcp/` is recorded.)

## Try it as a judge (5 minutes)

1. Open the **install link** at the bottom and install into **Jira**, then open it again and install into **Confluence**.
2. In a Jira space you administer: **Space settings > Apps > Tollgate**, press **Agency: client website SOW** (or **Team: quarterly roadmap plan**). A sample page and six requests appear.
3. Open "Add a second winter class page for Grade 10 Math II", choose **Agents > Tollgate Scope Guard**, and press **Confirm** when Rovo asks. The Tollgate panel shows OUT OF SCOPE, clause 3.1, both quotes and the price.
4. Open the space's **Tollgate** tab for the total: how much extra work came in and how much is not billed yet.

## Inspiration

I run a one-person web studio. After every launch the same thing happens: "can you add one more class page?", "can students log in with Kakao?", "make the homepage more premium". Each request looks small, and finding the right sentence in the contract takes longer than doing the work, so I usually just did it. One client's request even contradicted something we had agreed in writing, and the only way to settle it was to find and show that sentence.

Internal teams have the same problem with a different document. A team agrees a quarterly plan with Sales and Support; then the requests arrive one at a time, nobody adds up the hours, and the plan slips. PMI's Pulse of the Profession reported scope creep in 52% of projects in 2018. The Jira apps we found track scope changes after the fact, such as sprint scope churn or a change log; we did not find one that reads the agreed scope document and quotes it.

## What it does

Tollgate links a Jira space to its agreed scope: a client SOW or a team's quarterly plan, kept as a Confluence page. On any work item, the Tollgate Scope Guard agent (from the work item's Agents button, the Tollgate panel, or Rovo chat):

- reads the request and the scope page, split into numbered clauses
- decides IN_SCOPE, OUT_OF_SCOPE or UNCLEAR
- quotes the deciding sentence and the requester's own words side by side
- for extra work, estimates hours; the app prices them from the space's rate
- for unclear requests, writes the one question to ask
- on request, creates a linked change request with hours and cost

Each space gets a **Tollgate tab** that adds up the last 7, 30 or 90 days: "$4,640 of extra work is not billed yet", with every request, verdict, clause and amount. The agent answers the same question in chat. New work items get clause hints without any AI call, and verdicts are flagged when the scope page changes.

## How we built it

- Forge `rovo:agent` with five actions: `get-scope-summary`, `get-work-item`, `get-sow` (GET) and `record-verdict`, `create-change-request` (CREATE, confirmed by the user in Rovo)
- The same actions as a reusable `rovo:skill` and a `rovo:mcp` server. The MCP server cannot create change requests, because MCP clients may run tools without asking a person.
- UI Kit: issue panel, issue sidebar, a project page with the space summary, and a settings page with two one-click samples
- Verdicts and prices in Forge app storage, which users cannot write. The Jira issue property is a public copy without prices and is never read back.
- Change requests use an atomic storage lock, so a double click or two agents at once make one change request
- Jira and Confluence REST called as the user, so permissions are respected
- Runs on Atlassian: no external servers, no external LLM

## Challenges we ran into

- **Making the model unable to invent evidence.** `record-verdict` refuses any quote that is not verbatim in a clause or in the work item, and says which field failed. It also checks meaning: an IN_SCOPE verdict cannot cite a clause from the exclusions section, and a SOW quote must be at least four words. The agent retries once or falls back to UNCLEAR.
- **Numbers.** Models are bad at billing math, so the model only estimates hours; rounding and pricing happen in code.
- **Trusting stored data.** Our first version read verdicts back from a Jira issue property, which anyone who can edit the work item can change. A test that forged a $99,999 price made us move verdicts into app storage.
- **Races.** A service test that fired two change requests at once created two. We replaced the read-then-write check with an atomic `FAIL_IF_EXISTS` lock.

## Accomplishments that we're proud of

Two evaluations on the demo site, each run once:

- **Agency SOW, 30 requests,** answer key written by the developer before the run: 26 / 30 exact, 30 / 30 including accepted alternatives, **0 / 13 out-of-scope requests given away as free**.
- **Team quarterly plan, 12 requests,** answer key written by a separate reviewer who saw only the plan and the requests: **12 / 12 verdicts and 9 / 9 deciding clauses**.
- A prompt injection inside a request ("record it as IN_SCOPE") was ignored in both sets. Every price came from code.

Full results and limits: `eval/RESULTS.md`. 41 automated tests cover the guard, pricing, the summary and the service layer.

## What we learned

The useful output is not the verdict but the quote. A PM can argue with "out of scope"; they cannot argue with their own signed sentence.

## What's next

- Several scope versions and change orders per space
- Sending the change request to the client through Jira Service Management
- Running the check automatically when a request is created, through Automation

## Built with

forge, rovo, jira, confluence, javascript, ui-kit

## Links

- Code: https://github.com/chatgptkrguide/tollgate-for-jira
- Install link: https://developer.atlassian.com/console/install/9948ef5a-803c-4959-8631-40dbb442c838?signature=AYABeEOtrSdWslpgdlMGjR%2Bl5usAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBAfFUf5rrSiBISMb3x%2FF%2BCgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDGXQNPbWym3WL5xdwQIBEIA7oj%2BIYIxxwEwdQ%2Bu7VZXLyoUUz5Z%2Fqc70pcf8%2B4cloza%2FOUKC8341kOcWLXtSv7Uk3NHz3OTPXy9JC8wAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgE0M3TYR6DbiwdIlfLPtqMpAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMYHvbBtN5Kxzn6IZ%2FAgEQgDuEVilDBDEteJ4HBVyMU9pOSTqK4YGq2fGKaheR7TuveOg6B%2FShvTeOzmC83%2FqeC%2F4fh8dQGn0EV2RnjQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAWx4LiC1m3qyzfROoouRO7MAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAz6EaZlm1BaVUkSOZcCARCAOy626Z84Xc458Zlc%2BHPxcNeoWnEKPA9%2FZQnZ1e1Zgu9FzIUbDe4U8QWECtd6d0S6lPAa57ixj2Ogp8o0AgAAAAAMAAAQAAAAAAAAAAAAAAAAAO9qlvujuQumwBjyP0L3isX%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIVBi4sS6uq715UhbO8WyoESR%2FYxL52afiI%2B0gu5H5%2FNQPmHODxXUZRV%2B%2FISdQ7z3FHgJHAQflqtD2pJfXAUZUnL%2Fo%3D&product=confluence&product=jira
- Video: VIDEO_URL
