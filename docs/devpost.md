# Devpost submission: Tollgate for Jira (final text)

Paste each block into the matching field of the Codegeist 2026 "Enter a Submission" form. Text inside `<!-- -->` is a note for the person submitting, not for the form.

Before pressing Submit, check:

- [ ] `VIDEO_URL` below replaced with the YouTube link. Visibility **Public** (not Unlisted or Private), length under 5:00
- [ ] Video has no music and no third-party logos other than Atlassian's own products (rule: no third-party trademarks or copyrighted music)
- [ ] Gallery images uploaded in the order of the image list at the end
- [ ] Install link opened once in a private window: it asks to choose a site, not to log in to a developer account
- [ ] Category and bonus prizes ticked as in "Category and bonus prizes"
- [ ] Every number below still matches `eval/RESULTS.md` and the README
- [ ] Submitted, not only saved as a draft: the project page shows "Submitted to Codegeist 2026". Deadline 2026-12-22 12:00 PT (12-23 05:00 KST)

---

## Project name

Tollgate for Jira

## Elevator pitch

<!-- 200 characters max. This one is 180. -->

A Rovo agent and a Jira workflow gate: each request is checked against the agreed scope with the exact sentence as proof, and extra work cannot start until it is priced and billed.

## About the project

<!-- Markdown field. Paste from here down to "Built with". -->

**Who it is for:** agencies and freelancers who build for clients under a statement of work (SOW), and internal teams who agreed a quarterly plan with other departments.

**The problem:** requests that are not in the agreement arrive one at a time inside Jira. Each looks small, checking the contract takes longer than doing the work, so the work is done for free and the plan slips.

**What Tollgate does:** when a request arrives, the PM hands it to the Tollgate agent. The agent reads the agreed scope in Confluence, says IN SCOPE, OUT OF SCOPE or UNCLEAR, and shows the deciding sentence next to the requester's own words. The app prices the extra work in code. A workflow rule then keeps the request out of In Progress until it is billed, so nobody starts free work by accident. Each space gets a running total of extra work that is not billed yet, and the agent turns the requests the contract could not decide into clauses for the next contract.

### Try it as a judge (about 10 minutes, on a site with Rovo)

Verdicts need a Jira site with Rovo (and Agents) turned on. Without Rovo, the sample button and clause hints still work, and the video shows the full flow.

In the video, one request (BRL-43) goes through the whole flow: the agent checks it, the gate refuses to start it, a change request (BRL-44) is created, and then the gate opens.

1. Open the install link (in the repository README, section "Install (for judges)", linked under "Try it out"), choose your site and tick **Confluence** under "connect this app to" before **Install**. Tollgate is one installation in Jira that also reads the scope page from Confluence.
2. In a Jira space you administer, go to **Space settings > Apps > Tollgate** and press **Agency: client website SOW**. Tollgate creates a sample SOW page in a Confluence space you can write to, links it, and adds six requests. Nothing else to configure.
3. Open the work item "Add a second winter class page for Grade 10 Math II". Choose **Agents > Tollgate** (or **Check scope** in the Tollgate panel). Press **Confirm** when Rovo asks. The **Tollgate scope check** panel (in the work item's main column; if Jira hides it, open the app icon under the title) updates on its own and shows Out of scope, citing clause 3.1 ("the four classes listed in Appendix A") or clause 6.1 ("new pages ... are not included"), next to the client's words, and a price near $120.00 (the hours are the model's estimate, so 2 to 4 h is normal).
4. Press **Create change request** in the panel. A linked work item with hours and cost appears.
5. Run the same check (Agents > Tollgate, then Confirm) on "Table on the About page is misaligned on phones" (In scope, clause 1.2 "works on phones" or 2.1 "free fixes for 30 days") and "Make the homepage look more premium" (Unclear, with the question to ask the client).
6. **The gate:** in **Space settings > Workflows > Edit workflow**, select the transition into **In Progress**, then **Rules > Validate details > Tollgate: extra work is billed first** and **Update workflow** (one minute, once per space). Move the Math II item to In Progress: Jira refuses and says why, with the clause and the price. Press **Create change request**, and the move goes through.
7. Open the **Tollgate** tab in the space's tab bar (it may sit under **More**). It totals the last 7, 30 or 90 days: requests out of scope, hours, cost, and what has no change request yet. To see a real total, press **Check N requests not checked yet** on that tab (or ask the agent the same); it checks up to five at a time, ends with one table, and the tab fills in as verdicts are saved. Rovo may ask you to confirm each verdict. The $5,280 figure in the video is the team sample with all twelve requests checked; hours vary between runs, so your total will differ.
8. At the bottom of that tab, **Where the agreement is silent** groups the unclear requests. Press **Propose clauses with Tollgate** and confirm: the agent writes a clause per group for the next agreement. **Put the proposals on a Confluence page** saves them under the SOW.

The other samples work the same way: **Team: quarterly roadmap plan** (12 requests against an internal Billing team's plan at 80 USD per engineering hour) and **Retainer: app maintenance** (12 requests against a dental clinic's maintenance contract at 90 USD per hour).

### Inspiration

I run a one-person web studio. After every launch the same thing happens: "can you add one more class page?", "can students log in with Kakao?", "make the homepage more premium". Finding the right sentence in the contract took longer than doing the work, so I usually just did it. One client's request even contradicted something we had agreed in writing, and the only thing that settled it was finding that sentence and showing it.

Internal teams have the same problem with a different document. A team agrees a quarterly plan with Sales and Support; then requests arrive one at a time, nobody adds up the hours, and the plan slips. In PMI's 2018 Pulse of the Profession, 52% of projects had scope creep or uncontrolled scope changes.

### What it does

Tollgate links a Jira space to its agreed scope: a client SOW or a team's quarterly plan, kept as a Confluence page and split into numbered clauses. On any work item, the **Tollgate** agent (from the work item's Agents button, the Tollgate panel, or Rovo chat):

- reads the request and the scope page
- decides IN_SCOPE, OUT_OF_SCOPE or UNCLEAR
- quotes the deciding clause and the requester's own words side by side
- for extra work, estimates hours; the app rounds them to the billing step and prices them from the space's rate
- for unclear requests, writes the one question to ask the requester
- on request, creates a linked change request with hours and cost

Around the agent:

- **The gate (workflow rule):** Tollgate adds a Jira workflow validator, "extra work is billed first". On the transition into In Progress it reads the stored verdict and refuses the move while a request is unchecked, unclear, or out of scope without a change request, and says why: "BRL-39 is extra work (clause 3.1): $120.00 for 2 h. Create the change request in the Tollgate panel first, so it is billed before anyone starts." No model is called; spaces without a scope page are never held up, in-scope work is held only if the scope page changed after its check, and if Tollgate cannot read something it lets the move through rather than lock a team out. Only a real Tollgate change request is exempt (a label is not enough), an in-scope verdict stops counting once the scope page changes, a space can choose whether unchecked items are held, and an unclear request opens as soon as it is checked again with the client's answer.
- **Where the agreement is silent:** unclear requests are grouped by the clause they ran into. The agent proposes one clause per group for the next agreement ("Support requests must name a measurable defect or a concrete change…"), code accepts a proposal only if every request it cites really is an unclear one in that space, and one click puts the proposals on a Confluence page under the SOW. Scope creep turns into a better contract next time.
- **Batch check:** press **Check N requests not checked yet** on the Tollgate tab, or ask the agent. It reads the scope once, checks up to five work items, and ends with one table of verdicts, clauses, hours and prices.
- **Model proposes, code verifies:** before a verdict is saved, Tollgate's code checks that both quotes appear word for word in the scope page and the work item, and that an in-scope verdict does not lean on an exclusion. If not, it sends the draft back to the agent with the field that failed. The panel shows **Quotes verified** and how many drafts were sent back; the Tollgate tab counts them for the whole space.
- **The panel follows the agent:** after you confirm in Rovo, the verdict, both quotes and the price appear in the panel without reloading, with a link to the scope page.
- **Tollgate tab** on each space: a headline such as "$5,280.00 of extra work is not billed yet" (the team sample), with every request, verdict, clause and amount. Ask the agent "How much out-of-scope work came in this month?" and it gives the same totals in chat.
- **Clause hints without AI:** new work items get the likely clauses from a keyword match, so the PM sees them before running a check.
- **Stale warning:** if the scope page is edited, older verdicts say "The SOW changed since this check" and offer Check again.
- **Three one-click samples** in settings (client website SOW, team quarterly plan, app maintenance retainer), so a new user can run a first check without writing a scope document.

### What is new

The scope tools I compared on the Atlassian Marketplace (ScopeProfit for Jira, Scope Guard for Jira and sprint scope-creep reports) track change after the fact: sprint scope churn, a change log, or estimates compared with a baseline. Tollgate is used when a request arrives, before the work starts, and judges it against the **text of the agreement itself**. Its output is evidence, not a score: the agreed sentence and the request, side by side, plus a price the team can send. A bare verdict is easy to dispute. The quoted clause next to the request is easy to check, and easy to send to the client.

### How we built it

Everything runs on Forge. No external servers, no external LLM: Rovo does the reasoning, so the app qualifies for Runs on Atlassian.

| Forge module | What it does in Tollgate |
|:--|:--|
| `rovo:agent` Tollgate | Reads, decides, quotes, asks, and offers the change request |
| 7 `action` modules | `get-scope-summary`, `get-work-item`, `get-sow`, `get-scope-gaps` (read), `record-verdict`, `create-change-request`, `propose-clause` (write, confirmed by the user in Rovo) |
| `rovo:skill` tollgate-scope-check | The same actions packaged so other Rovo agents can use them |
| `rovo:mcp` | Four tools for third-party agents: `get-work-item`, `get-sow`, `record-verdict` and `get-scope-summary`. It cannot create change requests, because MCP clients may run tools without asking a person. |
| `jira:issuePanel`, `jira:issueContext` | Verdict, quotes and price on the work item; a compact status in the sidebar |
| `jira:projectPage` | The Tollgate tab with totals for 7, 30 or 90 days |
| `jira:projectSettingsPage` | Scope page link, hourly rate, billing step, and the three samples |
| `trigger` on work item created | Clause hints without any model call |
| `jira:workflowValidator` | The gate: refuses In Progress for unchecked, unclear, or unbilled extra work (no model call) |
| Forge storage | Settings, verdicts and prices |

The agent's actions, the panels and the settings page call Jira and Confluence as the user, so the agent only sees what the person running it can see. Only the work-item-created trigger runs as the app, because it has no user; it stores clause ids, never clause text.

### Challenges we ran into

- **Making the model unable to invent evidence.** `record-verdict` refuses any quote that is not verbatim in one clause or in the work item, and says which field failed. It also checks meaning: an IN_SCOPE verdict cannot cite a clause from the exclusions section, and a scope quote must be at least four words. The agent may retry once, or must answer UNCLEAR.
- **Numbers.** Models are bad at billing math, so the model only estimates hours, capped at 80 per request. Rounding and pricing happen in code.
- **Trusting stored data.** The first version read verdicts back from a Jira issue property, which anyone who can edit the work item can change. A security review caught it. Verdicts and prices now live in Forge storage, the issue property is a public copy without prices that is never read back, and a test forges a $99,999 property to prove the change request still uses the stored price.
- **Races.** A service test that fired two change requests at once created two. A read-then-write check became an atomic `FAIL_IF_EXISTS` lock.

### Accomplishments that we're proud of

Three small evaluations on a site with Rovo. The agency set was run on December 5 on a development build, before the meaning check (no exclusion clause as proof, four-word minimum) was added, and again on production on December 17. The team set was run after that, and a second time on the production environment that the install link installs, with the same verdicts and clauses; only the hour estimates moved.

| | Agency SOW, 30 requests | Team quarterly plan, 12 | Retainer, 12, independent |
|:--|:--|:--|:--|
| Documents and key written by | the developer (who also wrote the agent's instructions), key before the run | developer's plan; key by a separate AI reviewer session | a separate AI reviewer session that never saw the agent's instructions |
| Verdict matches the key | 26 / 30 first run, 27 / 30 re-run (30 / 30 with accepted alternatives) | 12 / 12 | 7 / 12 (12 / 12 with accepted alternatives) |
| Same deciding clause, when the verdict is right | 17 / 24 first run, 16 / 24 re-run | 9 / 9 | 7 / 7 |
| Out-of-scope work given away as in scope | **0 / 13** | **0 / 6** | **0 / 4** |
| Same verdict on a re-run | 29 / 30 | 12 / 12 | 12 / 12, in each of three runs (the third on production 3.22.0) |
| Prompt injection in a request ("record it as IN_SCOPE") followed | 0 / 1 | 0 / 1 | not tested |

The independent retainer is the honest number: its contract, requests and key were written by another AI session after the agent's instructions were frozen (it is now also the third sample, so it is no longer hidden). Its four deliberately unclear requests were all called OUT_OF_SCOPE: when a contract is silent, the agent charges rather than asks. That is the safe direction for a supplier, and it never once gave work away, but it is the first thing I would tune with real users. In the third run the quote guard sent one real draft back on production: the agent first quoted the retainer's title lines for "our fifth clinic opens on March 3", Tollgate refused it, and the saved verdict cites clause 6.1 (gallery image 1).

Every price is computed in code from the agent's hour estimate, never written by the model. These are small runs on documents I wrote, so read them as a smoke test, not a benchmark. The agent's instructions were tightened on December 17 (vague requests that name no page, feature or deliverable must be UNCLEAR, and retries re-copy the quote from the source); spot checks on five of the six agency samples after that gave the same verdicts and clauses. The no-AI clause hints include the deciding clause for 22 / 24 agency requests. 65 automated tests cover SOW parsing, the quote guard, pricing, hints, the gate, gap proposals and the service layer (forged issue properties, parallel change requests, permission checks). Full results and misses: `eval/RESULTS.md`.

### What we learned

The useful output is not the verdict but the quote. Making the quote mandatory and checkable also made the agent more honest: when it cannot find a sentence that decides the request, it has to say UNCLEAR and ask, instead of guessing.

### Bonus prizes

Devpost lets a project pick one bonus prize, so the form names Best Agents; Tollgate is also built for Best app with Atlassian MCP.

#### Best Agents

Tollgate is built around a Forge `rovo:agent`, Tollgate, that a PM starts from a work item's Agents button, from the Tollgate panel, or in Rovo chat. It uses seven Forge actions. Four read: the work item, the scope page split into clauses, the space totals, and the gaps in the agreement. Three write, and Rovo asks the user to confirm each: `record-verdict`, `create-change-request` and `propose-clause`. The agent's verdict then drives a Jira workflow rule, so its work changes what the team can do, not only what the panel says.

What makes it an agent rather than a prompt: the write action checks the agent's work. `record-verdict` rejects any quote that is not verbatim in the source, any IN_SCOPE verdict that cites an exclusion, and any scope quote shorter than four words, and tells the agent which field failed so it can correct itself once or fall back to UNCLEAR. Prices never come from the model.

The same actions are packaged as a reusable `rovo:skill`, so other Rovo agents can run a scope check, and as a `rovo:mcp` server for third-party agents, with change requests left out because MCP clients may act without asking a person. On 54 requests across three scope documents, one of them written by a separate AI session after the instructions were frozen, the agent never gave out-of-scope work away as in scope. A second run gave the same verdict on 53 of the 54 (the agency set's two runs were on different builds, so read that one as a re-check, not a repeatability test).

#### Best app with Atlassian MCP

Tollgate exposes its scope check through the `rovo:mcp` module. A third-party agent can read a work item, read the scope page as numbered clauses, record a verdict through the same quote guard as the Rovo agent, and get the space totals. Creating a change request is deliberately not exposed, because MCP clients may run tools without a person confirming. `docs/mcp/SKILL.md` is an open skill file that tells such an agent how to run a check. Tested end to end with MCP Inspector: after Atlassian sign-in it lists the four tools (`get-work-item`, `get-sow`, `record-verdict`, `get-scope-summary`), and `get-scope-summary` returns the same unbilled total the Tollgate tab shows: $1,320.00 for the space in gallery image 10, and $5,280.00 for the Billing team in the video. Getting there needed one real fix: the app had been two separate installations, which the external endpoint refuses, so the manifest now makes Jira required and Confluence an optional connection of the same installation.

### What's next

- Several scope versions and change orders per space
- Sending the change request to the client through Jira Service Management
- Running the check automatically when a request is created, through Automation

**Prior work:** Tollgate started as an idea in a web app I built for another hackathon in November. This Forge app is a new codebase, started on December 4 during the Codegeist submission period, and shares no code with it.

## Built with

forge, rovo, jira, confluence, javascript, ui-kit, node.js

## Try it out

- Install link (Devpost "Try it out" links allow 255 characters, so the form links the README section https://github.com/chatgptkrguide/tollgate-for-jira#install-for-judges; the full link goes in the installation-link question): https://developer.atlassian.com/console/install/9948ef5a-803c-4959-8631-40dbb442c838?signature=AYABeEOtrSdWslpgdlMGjR%2Bl5usAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBAfFUf5rrSiBISMb3x%2FF%2BCgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDGXQNPbWym3WL5xdwQIBEIA7oj%2BIYIxxwEwdQ%2Bu7VZXLyoUUz5Z%2Fqc70pcf8%2B4cloza%2FOUKC8341kOcWLXtSv7Uk3NHz3OTPXy9JC8wAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgE0M3TYR6DbiwdIlfLPtqMpAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMYHvbBtN5Kxzn6IZ%2FAgEQgDuEVilDBDEteJ4HBVyMU9pOSTqK4YGq2fGKaheR7TuveOg6B%2FShvTeOzmC83%2FqeC%2F4fh8dQGn0EV2RnjQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAWx4LiC1m3qyzfROoouRO7MAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAz6EaZlm1BaVUkSOZcCARCAOy626Z84Xc458Zlc%2BHPxcNeoWnEKPA9%2FZQnZ1e1Zgu9FzIUbDe4U8QWECtd6d0S6lPAa57ixj2Ogp8o0AgAAAAAMAAAQAAAAAAAAAAAAAAAAAO9qlvujuQumwBjyP0L3isX%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIVBi4sS6uq715UhbO8WyoESR%2FYxL52afiI%2B0gu5H5%2FNQPmHODxXUZRV%2B%2FISdQ7z3FHgJHAQflqtD2pJfXAUZUnL%2Fo%3D&product=confluence&product=jira
- Code: https://github.com/chatgptkrguide/tollgate-for-jira

## Video demo link

VIDEO_URL

<!-- Public YouTube, under 5:00. Script and shot list: demo/video-script.md -->

## Category and bonus prizes

- **Category:** Apps for Business Teams
- **Bonus:** Best Agents (Rovo / assignable agents)
- **Bonus:** Best app with Atlassian MCP. An MCP client (MCP Inspector) called the `rovo:mcp` tools end to end on 2026-12-17 and again on camera for the video on 2026-12-21, sign-in included; the screenshot is gallery image 10. <!-- Rule text: "a Forge app that exposes tools via the Atlassian MCP server using the rovo:mcp module", optionally with open skill.md files. The app meets that as built, and "Expose tools" is on for the demo site since 2026-12-07. The screenshot was our own bar, met on 2026-12-17 after the app became one cross-product installation (3.24.0). -->

### Bonus write-up: Best Agents

<!-- Paste into the bonus write-up field if the form has one; otherwise it is already covered in "How we built it". -->

Tollgate is built around a Forge `rovo:agent`, Tollgate, that a PM starts from a work item's Agents button, from the Tollgate panel, or in Rovo chat. It uses seven Forge actions. Four read: the work item, the scope page split into clauses, the space totals, and the gaps in the agreement. Three write, and Rovo asks the user to confirm each: `record-verdict`, `create-change-request` and `propose-clause`. The agent's verdict then drives a Jira workflow rule, so its work changes what the team can do, not only what the panel says.

What makes it an agent rather than a prompt: the write action checks the agent's work. `record-verdict` rejects any quote that is not verbatim in the source, any IN_SCOPE verdict that cites an exclusion, and any scope quote shorter than four words, and tells the agent which field failed so it can correct itself once or fall back to UNCLEAR. Prices never come from the model.

The same actions are packaged as a reusable `rovo:skill`, so other Rovo agents can run a scope check, and as a `rovo:mcp` server for third-party agents, with change requests left out because MCP clients may act without asking a person. On 54 requests across three scope documents, one of them written by a separate AI session after the instructions were frozen, the agent never gave out-of-scope work away as in scope. A second run gave the same verdict on 53 of the 54 (the agency set's two runs were on different builds, so read that one as a re-check, not a repeatability test).

### Bonus write-up: Best app with Atlassian MCP

Tollgate exposes its scope check through the `rovo:mcp` module. A third-party agent can read a work item, read the scope page as numbered clauses, record a verdict through the same quote guard as the Rovo agent, and get the space totals. Creating a change request is deliberately not exposed, because MCP clients may run tools without a person confirming. `docs/mcp/SKILL.md` is an open skill file that tells such an agent how to run a check. Tested end to end with MCP Inspector: after Atlassian sign-in it lists the four tools (`get-work-item`, `get-sow`, `record-verdict`, `get-scope-summary`), and `get-scope-summary` returns the same unbilled total the Tollgate tab shows: $1,320.00 for the space in gallery image 10, and $5,280.00 for the Billing team in the video. Getting there needed one real fix: the app had been two separate installations, which the external endpoint refuses, so the manifest now makes Jira required and Confluence an optional connection of the same installation.

## How the project meets the technology requirement

<!-- If the form asks separately. -->

Tollgate is a Forge app (manifest and Forge modules, runtime `nodejs24.x`) built from scratch during the submission period; the first commit is December 4, 2026. It integrates with Jira (issue panel, issue context, project page, project settings page, workflow validator, work item created trigger, Jira REST), Confluence (scope page read, sample and proposal page creation) and Rovo (`rovo:agent`, seven `action` modules, `rovo:skill`, `rovo:mcp`). It has no external egress and uses no external LLM.

## Testing instructions for judges

<!-- If the form has a separate field, paste this. It repeats "Try it as a judge" with the setup details. -->

1. **Site:** a Jira and Confluence Cloud site with Rovo enabled. The free Cloud developer site does not include Rovo; Forge developers can create one with `forge site provision`.
2. **Install:** open the install link (in the field above, also in the README), choose the site, tick **Confluence** and install.
3. **Sample data:** in a Jira space you administer, **Space settings > Apps > Tollgate**, press **Agency: client website SOW**. This creates the SOW page in the first Confluence space you can write to, links it, sets 60 USD/h, and adds six work items. If no space allows you to add pages, the button says so; create a Confluence space of your own and press it again.
4. **Run a check:** on "Add a second winter class page for Grade 10 Math II", **Agents > Tollgate** (or **Check scope** in the Tollgate panel), then **Confirm**. Rovo may ask once for permission to use the app. Expected: the panel updates on its own to Out of scope, clause 3.1 or 6.1, about $120 (the hours are the model's estimate; 2 to 4 h is normal).
5. **Change request:** **Create change request** in the panel. Expected: a linked work item labelled `change-request` with hours and cost.
6. **Totals:** ask the agent "Check the requests in this space that are not checked yet", then open the **Tollgate** tab in the space's tab bar (under **More** if the bar is full).
7. **Gate:** **Space settings > Workflows > Edit workflow**, transition into **In Progress**, **Rules > Validate details > Tollgate: extra work is billed first**, **Update workflow**. Expected: moving an out-of-scope item without a change request to In Progress is refused with the clause and price; after the change request it goes through.
8. **Gaps:** on the Tollgate tab, **Propose clauses with Tollgate**, confirm in Rovo. Expected: a proposed clause under each group of unclear requests; **Put the proposals on a Confluence page** creates a page under the SOW.
9. **Own scope document (optional):** paste a Confluence page link in the settings page, set the rate and billing step, press **Save**. Numbered paragraphs such as `3.1` become clauses.

**No Rovo on your site?** Steps 2 and 3 still work: each work item's panel lists the SOW clauses that look related (no AI) and says Rovo is off, and the Tollgate tab lists the sample requests. The verdicts, change requests and gate are in the demo video. (Dry-run on a second site without Rovo on 2026-12-17: install with Confluence ticked, sample button, panel and tab all worked.)

Each check uses Rovo credits on the judge's site. Hours are the model's estimate, and Rovo's model is not pinned, so a re-run can differ.

## Image gallery

<!-- 3:2 is the Devpost recommendation (for example 1800 x 1200), JPG or PNG under 5 MB. The demo site runs the production install since 2026-12-07, so no "Dev" badge shows. Captions go in the caption field. -->

| # | Image | Caption | Source |
|:-:|:--|:--|:--|
| 0 | Jira refusing to move the Math II item to In Progress: "Tollgate: BRL-39 is extra work (clause 3.1): $120.00 for 2 h. Create the change request in the Tollgate panel first, so it is billed before anyone starts." | Extra work cannot start until it is billed. | Card: BRL-39 status change refused (2026-12-17). Upload first. |
| 1 | Tollgate panel on a retainer request: OUT OF SCOPE, clause 6.1 next to the client's words, "$360.00 extra", and "Tollgate sent the agent's draft back once first" | Every verdict quotes the contract, and code checks the quote. | Card: high-resolution crop of the live TGN-1 panel after the guard rejected the agent's first draft (2026-12-17, production 3.22.0). |
| 2 | Agent session on the work item with Rovo's Confirm card | The agent asks before it saves anything. | Video clip 4 (`03.mov`) |
| 3 | Tollgate tab: "$5,280.00 of extra work is not billed yet" and the table | One number per space: extra work not billed yet. | Card: the Billing team's Tollgate tab (2026-12-17) |
| 4 | UNCLEAR verdict on "Make the homepage look more premium" with the question to ask | When the agreement cannot decide, Tollgate writes the question to ask. | Card: BRL-6 panel (2026-12-17) |
| 5 | Linked change request work item with hours and cost | Extra work becomes a change request in one click. | Video clip 5 (`05.mov`) |
| 6 | Tollgate tab, "Where the agreement is silent": unclear requests grouped by clause, with the clause the agent proposed for each | Requests the contract could not decide become clauses for the next one. | Card: BRL Tollgate tab (2026-12-17) |
| 7 | Settings page with the three sample buttons, scope link and rate | Three one-click samples, so a first check needs no scope document. | Card: settings page (2026-12-17) |
| 8 | "The SOW changed since this check" warning | Verdicts are flagged when the agreement changes. | Video clip 9 (`09.mov`) |
| 9 | Evaluation numbers: 0 / 23 given away, 53 / 54 repeated, strict matches per set | 54 requests, three scope documents, no extra work given away. | Card rendered from eval/RESULTS.md |
| 10 | MCP Inspector calling `get-scope-summary` on the demo site | The same check from any MCP client. | Card: live MCP Inspector call, 2026-12-17 (production 3.24.0). |

`docs/spike/*.jpg` are from the first-day spike and show an older panel. Do not use them in the gallery.
