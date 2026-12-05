# Devpost submission text (draft)

**Name:** Tollgate for Jira
**Tagline:** Every client request gets a scope verdict with the SOW sentence that backs it.
**Category:** Apps for Business Teams. Bonus: Best Rovo Agent.

## Inspiration

I run a one-person web studio. After every launch the same thing happens: "can you add one more class page?", "can students log in with Kakao?", "make the homepage more premium". Each request looks small, and finding the right sentence in the contract takes longer than doing the work, so I usually just did it. One client's request even contradicted something we had agreed in writing, and the only way to settle it was to find and show that sentence. PMI's Pulse of the Profession reported scope creep in 52% of projects in 2018. Existing Jira apps track scope changes after the work is done; none of them read the contract.

## What it does

Tollgate links a Jira project to its SOW page in Confluence. On any work item, the Tollgate Scope Guard agent (from the work item's Agents button, the Tollgate panel, or Rovo chat):

- reads the request and the SOW, split into numbered clauses
- decides IN_SCOPE, OUT_OF_SCOPE or UNCLEAR
- quotes the deciding SOW sentence and the client's own words side by side
- for extra work, estimates hours; the app prices them from the project's rate
- for unclear requests, writes the one question to ask the client
- on request, creates a linked change request with hours and cost

New work items get a hint without any AI call: the clauses that look related. If the SOW page changes, earlier verdicts are flagged.

## How we built it

- Forge `rovo:agent` with four actions: `get-work-item`, `get-sow` (GET) and `record-verdict`, `create-change-request` (CREATE, confirmed by the user in Rovo)
- The same actions as a reusable `rovo:skill` and a `rovo:mcp` server
- UI Kit issue panel, issue context (sidebar) and project settings page; verdicts stored as an issue property
- One-click sample data in the settings page (SOW page in Confluence plus six requests), so anyone can try it in minutes
- Event trigger on work item creation for the clause hints; Forge KVS for project settings
- Jira and Confluence REST called as the user, so permissions are respected
- Runs on Atlassian: no external servers, no external LLM

## Challenges we ran into

- **Making the model unable to invent evidence.** `record-verdict` refuses any quote that is not verbatim in a clause or in the work item, and says which field failed. The agent retries once or falls back to UNCLEAR. In our evaluation all 30 stored verdicts passed it: every saved quote appears verbatim in the SOW and in the work item.
- **Numbers.** Models are bad at billing math, so the model only estimates hours; rounding and pricing happen in code.
- **Where the agent runs.** The free developer site has no Rovo. We used a provisioned demo site, confirmed that a Forge agent shows up in the work item's Agents picker, and that CREATE actions run there after the user confirms.

## Accomplishments that we're proud of

On 30 labeled requests (written before the run): 26 / 30 exact, 30 / 30 including accepted alternatives, **0 / 13 out-of-scope requests given away as free**, and a prompt injection inside a request ignored. Every price came from code. Full results: `eval/RESULTS.md`.

## What we learned

The useful output is not the verdict but the quote. A PM can argue with "out of scope"; they cannot argue with their own signed sentence.

## What's next

- Several SOW versions and change orders per project
- A portfolio view: "which open requests are outside scope, and what are they worth?"
- Sending the change request to the client through Jira Service Management

## Built with

forge, rovo, jira, confluence, javascript, ui-kit

## Links

- Code: https://github.com/chatgptkrguide/tollgate-for-jira
- Install link: INSTALL_LINK
- Video: VIDEO_URL
