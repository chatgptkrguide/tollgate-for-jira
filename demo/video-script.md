# Demo video script (target 3:15, hard limit under 5:00)

Result first: the judge sees a verdict with a price inside the first 10 seconds. The narration text is kept in step with `edit.json` of the video tools (2026-12-17 cut: shorter problem, setup, stale-warning and under-the-hood segments). Cut every wait for the agent; show "thinking" for one second at most.

Recorded on the demo site with Rovo. Prepare before recording:

- Space BRL (agency sample): BRL-40, a fresh "Add a second winter class page for Grade 10 Math II" work item, not yet checked (see "Recording items" below)
- Space BIL (team sample) with all 12 requests checked, so its Tollgate tab shows the total
- Confluence page "SOW - Brightline Academy" open in a second tab, scrolled to clause 3.1
- Browser zoom 110 %, notifications off, one window, cookie banner dismissed
- The demo site runs the **production** install since 2026-12-07 (same as the judges' install link), so no "Dev" badge shows. Its app storage started empty that day: BIL-1 to BIL-12 were checked again. On 2026-12-08 BRL-1, BRL-2, BRL-6 and BRL-39 were checked, and BRL-40 was created unchecked for clip 4.

| Time | Screen | Narration |
|:--|:--|:--|
| 0:00–0:12 | Tollgate panel on the Math II item: OUT OF SCOPE, clause 3.1 quote next to the client's words, "$120.00 extra" | "A client asked for one more class page. Tollgate says it is out of scope, shows the contract sentence that says so next to the client's words, and prices it: 120 dollars." |
| 0:12–0:27 | Jira board with a column of client requests | "I build websites for small clients. After launch, small requests keep coming. Checking the contract takes longer than doing the work, so I do it for free. Internal teams have the same problem with a quarterly plan." |
| 0:27–0:35 | Space settings > Apps > Tollgate: the three sample buttons, then the SOW link and rate | "Tollgate links a Jira space to its agreed scope in Confluence. A sample loads in one click." |
| 0:35–1:15 | Math II item > Agents > Tollgate Scope Guard; cut to the Confirm card; Confirm; panel fills in | "I hand the request to the Tollgate agent. It reads the request and the SOW, and Rovo asks me to confirm before anything is saved. Clause 3.1 covers four classes; this is a fifth. The hours are the agent's estimate; the price is computed in code from my rate." |
| 1:15–1:35 | Create change request > the linked CR work item | "One click turns it into a change request, linked to the original, ready to send to the client." |
| 1:35–2:00 | About table item: IN SCOPE (1.2 or 2.1; the 2026-12-08 check cited 1.2). Premium homepage: UNCLEAR with the question to ask | "Not everything is extra. The contract promises the site works on phones, so a broken table on a phone is in scope. When the contract cannot decide, Tollgate says unclear and writes the question to ask." |
| 2:00–2:30 | BIL space > Tollgate tab: "$5,280.00 of extra work is not billed yet", the table; then Rovo chat answering "How much out-of-scope work came in this month?" | "Here is a Billing team's quarter. Twelve requests from Sales and Support, six outside the plan, 66 hours nobody had added up. The agent gives the same totals in chat." |
| 2:30–2:40 | Edit the SOW in Confluence, back to the panel: "The SOW changed since this check" | "If the agreed scope changes, old verdicts are flagged so nobody relies on them." |
| 2:40–3:04 | README "How it works", then the evaluation table | "Under the hood: a Forge Rovo agent with five actions, also packaged as a reusable skill and an MCP server. Every quote is checked against the source before it is saved, and prices never come from the model. On 54 requests across three contracts, it never marked extra work as in scope." |
| 3:04–3:14 | Logo and one line | "Tollgate: a verdict for any request, with the sentence that backs it." |

Captions: export an English .srt from this table after recording, adjusted to the real timings.

Rules that apply to the video (Codegeist 2026 official rules, section 4): under five minutes, uploaded to YouTube and publicly visible, shows the app working, and no third-party trademarks or copyrighted music. Record without music. In clip 10 keep the browser chrome and the GitHub header out of frame, or show the README from a local Markdown preview.

## Shot list (record each as its own clip, then cut)

| # | File | Clip | Where | Notes |
|:-:|:-:|:--|:--|:--|
| 1 | `04.mov` | Panel on the Math II item after the verdict: OUT OF SCOPE, 3.1 quote, request quote, "$120.00 extra" | BRL-39 (already checked), or BRL-40 after clip 4 | Used twice: opening hook (0:00) and the result (1:10) |
| 2 | `01.mov` | Board with the client requests | BRL board | 5 s slow pan |
| 3 | `02.mov` | Settings: three sample buttons, SOW link, rate | BRL > Space settings > Apps > Tollgate | Do not press a sample button on camera; it creates data |
| 4 | `03.mov` | Agents > Tollgate Scope Guard on the fresh Math II item, Confirm card, Confirm | BRL-40 | Cut the thinking time to 1 s |
| 5 | `05.mov` | Create change request, then open the linked CR | BRL-40 (or BRL-39) | BRL-1 already has an old CR (BRL-7); do not use it |
| 6 | `06.mov` | About table item: IN SCOPE 1.2 or 2.1; premium homepage: UNCLEAR with the question | BRL-2, BRL-6 | Already checked 2026-12-08 |
| 7 | `07.mov` | Tollgate tab: "$5,280.00 of extra work is not billed yet" and the table | BIL > Tollgate tab, 30 days | Already checked: BIL-1 to BIL-12 |
| 8 | `08.mov` | Rovo chat: "How much out-of-scope work came in for BIL this month, and what is not billed yet?" | BIL, Ask Rovo > Tollgate Scope Guard | Wait for the full answer, then cut |
| 9 | `09.mov` | Edit one word in the SOW, back to the panel: "The SOW changed since this check" | Confluence page 3080196 "SOW - Brightline Academy", then BRL-39 | Record this last of the BRL clips. The check compares the page version number, so undoing the edit does not clear the warning: every BRL verdict shows it until that item is checked again |
| 10 | `10.mov` | README "How it works" and the evaluation table | GitHub README | Scroll slowly |
| 11 | `end-card.png` | End card: logo and the one line | Any editor | 5 s |

Recording order (different from the order in the video): clips 2, 3, 4, 1, 5, 6 in BRL, then 7 and 8 in BIL, then 9, then 10 and 11. The recordings are saved under that order as `01.mov` to `10.mov` (the File column); clip 11 is a ready-made image, not a recording. Take the gallery screenshots of the BRL panels before clip 9.

## Recording items (demo site one-atlas-awcp, production install, as of 2026-12-08)

| Key | What | State | Used in |
|:--|:--|:--|:--|
| BRL-40 | "Add a second winter class page for Grade 10 Math II" | Not checked | Clip 4 (check on camera), then 1 and 5 |
| BRL-39 | Same request | OUT OF SCOPE, clause 3.1, 2 h, $120.00; no change request yet | Clip 1 and 9, backup for 5 |
| BRL-2 | "Table on the About page is misaligned on phones" | IN SCOPE, clause 1.2 | Clip 6 |
| BRL-6 | "Make the homepage look more premium" | UNCLEAR, with a question | Clip 6 |
| BIL-1 to BIL-12 | Billing team requests | 6 out of scope, 66 h, $5,280.00 not billed | Clips 7 and 8 |

Screen order for clips 4, 1 and 5 on BRL-40:

1. Open https://one-atlas-awcp.atlassian.net/browse/BRL-40
2. **Agents** (next to the status) > **Tollgate Scope Guard (Recommended)**. The agent session starts under "Agent sessions".
3. The session card shows "Record scope verdict" with the verdict and both quotes. Press **Confirm**.
4. The session answers with OUT_OF_SCOPE, clause 3.1, 2 hours, $120.00, and asks whether to create a change request. Leave it.
5. Open the panel: the app icon under the title (View app actions) > **Tollgate scope check**. It shows Out of scope, Clause 3.1, $120.00 extra, 2 h at 60 USD/h, the two quotes, **Create change request** and **Check again**. This is clip 1.
6. Press **Create change request**, then open the linked work item. This is clip 5.

In Ask Rovo the agent picker lists two "Tollgate Scope Guard" entries (one is left over from the removed development install). Use the one with the green four-dot icon; the work item's Agents button shows only the working one.
