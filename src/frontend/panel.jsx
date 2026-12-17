// Issue panel and sidebar (UI Kit): the stored verdict with both quotes, the price, and the change request button.
// The same resource renders in two places: the full issue panel and the narrow sidebar (jira:issueContext).
// The sidebar shows a compact summary so the page does not repeat the whole verdict twice.
// React must stay in scope: the Forge bundler uses the classic JSX transform.
import React, { useEffect, useRef, useState } from 'react'; // eslint-disable-line no-unused-vars
import ForgeReconciler, {
  Box, Button, Inline, Link, Lozenge, SectionMessage, Spinner, Stack, Text, useProductContext,
} from '@forge/react';
import { invoke, rovo } from '@forge/bridge';

const LOZENGE = {
  IN_SCOPE: { appearance: 'success', label: 'In scope' },
  OUT_OF_SCOPE: { appearance: 'removed', label: 'Out of scope' },
  UNCLEAR: { appearance: 'moved', label: 'Unclear' },
};

const askAgent = (issueKey, recheck) => rovo.open({
  type: 'forge',
  agentKey: 'tollgate-agent',
  agentName: 'Tollgate Scope Guard',
  prompt: recheck ? `Check the scope of ${issueKey} again; the SOW may have changed.` : `Is ${issueKey} in scope?`,
});

// Clause text usually starts with its own number; add it only when it does not.
const labelled = (c) => (c.text.startsWith(c.id) ? c.text : `${c.id} ${c.text}`);
const clip = (t, n) => (t && t.length > n ? `${t.slice(0, n)}…` : t);

// "5 min ago", "yesterday", "3 days ago": matches how Jira shows times and avoids mixed-locale dates.
function ago(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const d = Math.round(s / 86400);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

const Quote = ({ label, children }) => (
  <Box xcss={{ borderLeftWidth: 'border.width.outline', borderLeftStyle: 'solid', borderLeftColor: 'color.border.brand', paddingInlineStart: 'space.100' }}>
    <Stack space="space.050">
      <Text size="small" weight="semibold" color="color.text.subtle">{label}</Text>
      <Text>{children}</Text>
    </Stack>
  </Box>
);

const NoRovo = () => (
  <SectionMessage appearance="information" title="Rovo is off on this site">
    <Text>Scope verdicts are made by the Tollgate Rovo agent. Ask a site admin to turn on Rovo, then check again.</Text>
  </SectionMessage>
);

// The model proposes; Tollgate's code checked both quotes before this verdict was saved. Say so, and say how often it sent a draft back.
const GuardNote = ({ guard, priced, clauseId, issueKey }) => {
  const n = guard?.sentBack ?? 0;
  return (
    <Stack space="space.050">
      {/* Badge on its own line: next to text, UI Kit shrinks it to "Quotes…" */}
      <Box><Lozenge appearance="success">Quotes verified</Lozenge></Box>
      <Text size="small" color="color.text.subtle">{`Before saving, Tollgate's code found the SOW quote word for word in ${clauseId ? `clause ${clauseId}` : 'the SOW'} and the request quote in ${issueKey ?? 'this work item'}.${priced ? ' The price is computed from your rate, not by the model.' : ''}`}</Text>
      {n ? (
        <Text size="small" color="color.text.subtle">
          {`Tollgate sent the agent's draft back ${n === 1 ? 'once' : `${n} times`} first: ${guard.reasons[0] ?? 'a quote did not match'}.`}
        </Text>
      ) : null}
    </Stack>
  );
};

const App = () => {
  const context = useProductContext();
  const compact = context?.extension?.type === 'jira:issueContext';
  const [state, setState] = useState(null);
  const [rovoOn, setRovoOn] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [loadError, setLoadError] = useState(null);

  const load = () => invoke('getState').then(setState).catch((e) => setLoadError(e.message));

  // The agent saves its verdict in another part of the page (Rovo), so the panel cannot hear about it.
  // While a check may be running, ask again every few seconds until the verdict changes.
  const timer = useRef(null);
  const [watching, setWatching] = useState(false);
  const stopWatching = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setWatching(false);
  };
  const watch = (prevCheckedAt, everyMs = 4000, maxTries = 60, visible = true) => {
    stopWatching();
    setWatching(visible);
    // Keep listening, but give the button back after 30 s in case the user closed Rovo without confirming.
    if (visible) setTimeout(() => setWatching(false), 30000);
    let tries = 0;
    timer.current = setInterval(async () => {
      tries += 1;
      const next = await invoke('getState').catch(() => null);
      if (next && (next.verdict?.checkedAt ?? null) !== prevCheckedAt) {
        setState(next);
        stopWatching();
      } else if (tries >= maxTries) {
        stopWatching();
      }
    }, everyMs);
  };
  useEffect(() => stopWatching, []);
  // The agent may be started from the work item's Agents button, and Jira may redraw this panel when the
  // Rovo pane opens, which loses a watch started by a click. So every panel listens quietly for 5 minutes.
  useEffect(() => {
    if (state && state.configured && !timer.current) watch(state.verdict?.checkedAt ?? null, 6000, 50, false);
  }, [state?.configured, state?.verdict?.checkedAt]);

  const check = (recheck) => {
    askAgent(state.issueKey, recheck);
    watch(state.verdict?.checkedAt ?? null);
  };

  useEffect(() => {
    load();
    // Older hosts may not answer isRovoEnabled; assume Rovo is on rather than hide the buttons.
    try {
      Promise.resolve(rovo.isEnabled()).then((on) => setRovoOn(on !== false)).catch(() => setRovoOn(true));
    } catch {
      setRovoOn(true);
    }
  }, []);

  if (loadError) {
    return (
      <SectionMessage appearance="error" title="Tollgate could not load">
        <Text>Reload the page. If this stays, check that Tollgate is installed in both Jira and Confluence. ({loadError})</Text>
      </SectionMessage>
    );
  }
  if (!state) return <Spinner label="Loading scope check" />;

  if (!state.configured) {
    return (
      <SectionMessage appearance="information" title="Tollgate is not set up for this space">
        <Text>A space admin links the SOW page in Space settings › Apps › Tollgate. A sample SOW can be added there in one click.</Text>
      </SectionMessage>
    );
  }

  const v = state.verdict;
  if (!v) {
    const hints = state.draft?.candidates ?? [];
    return (
      <Stack space="space.150">
        <Text>Not checked yet.</Text>
        {hints.length ? (
          <Stack space="space.050">
            <Text size="small" weight="semibold" color="color.text.subtle">SOW clauses that look related</Text>
            {hints.slice(0, compact ? 3 : hints.length).map((c) => (
              <Text key={c.id}>{c.exclusion ? 'Possible exclusion: ' : ''}{clip(labelled(c), compact ? 90 : 160)}</Text>
            ))}
          </Stack>
        ) : null}
        {rovoOn ? (
          <Stack space="space.050">
            <Box><Button appearance="primary" onClick={() => check(false)}>Check scope</Button></Box>
            <Text size="small" color="color.text.subtle">Or open Agents › Tollgate Scope Guard on this work item. This panel updates on its own after you press Confirm in Rovo.</Text>
          </Stack>
        ) : <NoRovo />}
      </Stack>
    );
  }

  const createCr = async () => {
    setBusy(true);
    setError(null);
    const res = await invoke('createChangeRequest').catch((e) => ({ error: e.message }));
    setBusy(false);
    if (res?.error) setError(res.error);
    await load();
  };

  const look = LOZENGE[v.verdict];
  const clause = v.sowClauseId ? `Clause ${v.sowClauseId}${v.sowClauseHeading ? ` · ${v.sowClauseHeading.replace(/^\d+\.\s*/, '')}` : ''}` : 'No clause covers this';

  return (
    <Stack space="space.150">
      {/* Verdict on its own line so the badge is never cut off in the narrow sidebar */}
      <Stack space="space.050">
        <Box><Lozenge appearance={look.appearance} isBold>{look.label}</Lozenge></Box>
        <Text size="small" color="color.text.subtle">
          {clause}
          {state.sowPageUrl && !compact ? ' · ' : null}
          {state.sowPageUrl && !compact ? <Link href={state.sowPageUrl} openNewTab>Open the SOW</Link> : null}
        </Text>
      </Stack>

      {v.verdict === 'OUT_OF_SCOPE' && v.amountText ? (
        <Stack space="space.0">
          <Text weight="bold">{v.amountText} extra</Text>
          <Text size="small" color="color.text.subtle">{v.billedHours} h at {v.hourlyRate} {v.currency}/h</Text>
        </Stack>
      ) : null}
      {v.verdict === 'UNCLEAR' && v.clientQuestion ? <Quote label="Ask the client">{v.clientQuestion}</Quote> : null}

      {state.sowChanged ? (
        <SectionMessage appearance="warning" title="The SOW changed since this check">
          <Text>Check again before relying on this verdict.</Text>
        </SectionMessage>
      ) : null}
      {error ? <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage> : null}

      {v.sowQuote ? <Quote label="SOW says">{compact ? clip(v.sowQuote, 140) : v.sowQuote}</Quote> : null}
      {compact ? null : <Quote label="Request says">{v.requestQuote}</Quote>}
      {compact ? null : <Text>{v.reasoning}</Text>}
      {compact ? null : <GuardNote guard={v.guard} priced={v.verdict === 'OUT_OF_SCOPE'} clauseId={v.sowClauseId} issueKey={state.issueKey} />}

      <Stack space="space.100">
        {v.changeRequestKey ? (
          <Text>Change request: <Link href={`/browse/${v.changeRequestKey}`}>{v.changeRequestKey}</Link></Text>
        ) : null}
        <Inline space="space.100" shouldWrap>
          {v.verdict === 'OUT_OF_SCOPE' && !v.changeRequestKey ? (
            <Button appearance="primary" onClick={createCr} isDisabled={busy}>{busy ? 'Creating…' : 'Create change request'}</Button>
          ) : null}
          {rovoOn ? <Button appearance="subtle" onClick={() => check(true)} isDisabled={watching}>{watching ? 'Waiting for the agent…' : 'Check again'}</Button> : null}
        </Inline>
      </Stack>

      <Text size="small" color="color.text.subtlest">Checked {ago(v.checkedAt)} against SOW version {v.sowVersion}</Text>
    </Stack>
  );
};

ForgeReconciler.render(<App />);
