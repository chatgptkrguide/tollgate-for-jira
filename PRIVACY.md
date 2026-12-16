# Privacy

Tollgate for Jira runs entirely on Atlassian Forge. It has no servers of its own and sends no data outside Atlassian.

What it stores:

- **Project settings** in Forge app storage: the SOW page link and id, page title, hourly rate, currency, billing step and two on/off options.
- **Scope verdicts** in Forge app storage: the verdict, the quoted SOW and request sentences, reasoning, hours, price, the change request key and the SOW page version. This stored copy is the one the app uses.
- **A public copy of the verdict** as a Jira issue property on the work item (`tollgate.verdict`), without hours or price, so other tools can read the verdict. The app never reads it back.
- **Clause hints** as a Jira issue property (`tollgate.draft`): ids of SOW clauses that look related, never their text. The text is looked up as the person viewing the work item.

Tollgate stores no account ids, names or emails of its own. The quoted request sentence is copied from the work item, so it contains whatever the requester wrote there.

What it creates when you ask: comments on work items, change-request work items and links, and, from the sample-data button, one Confluence page and six work items.

App logs: when a check or a Jira/Confluence call fails, the app writes a short error line to Forge logs (for example which quote failed the check). The developer uses these logs only to fix problems. Site admins can turn off the developer's log access in admin.atlassian.com.

Jira and Confluence are read as the person using the app, so Tollgate sees only what that person can see. The Rovo agent's language model is provided by Atlassian Rovo under Atlassian's terms.

Issue properties, comments and created work items stay in Jira like any other content after the app is uninstalled. App storage follows Atlassian's Forge data retention rules.

Contact: open an issue at https://github.com/chatgptkrguide/tollgate-for-jira/issues
