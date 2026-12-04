// Issue panel (UI Kit): the stored verdict with both quotes, the price, and the change request button.
import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box, Button, Inline, Link, Lozenge, SectionMessage, Spinner, Stack, Strong, Text, Em,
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
const labelled = (c) => (c.text.startsWith(c.id) ? c.text : `${c.id} — ${c.text}`);
const clip = (t, n) => (t.length > n ? `${t.slice(0, n)}…` : t);

const Quote = ({ label, children }) => (
  <Box xcss={{ borderLeftWidth: 'border.width.outline', borderLeftStyle: 'solid', borderLeftColor: 'color.border.brand', paddingInlineStart: 'space.100' }}>
    <Text><Strong>{label}</Strong></Text>
    <Text><Em>{children}</Em></Text>
  </Box>
);

const App = () => {
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const load = () => invoke('getState').then(setState).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  if (error) return <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>;
  if (!state) return <Spinner label="Loading scope check" />;

  if (!state.configured) {
    return (
      <SectionMessage appearance="information" title="Tollgate is not set up for this project">
        <Text>A project admin links the SOW page in Project settings › Tollgate.</Text>
      </SectionMessage>
    );
  }

  const v = state.verdict;
  if (!v) {
    return (
      <Stack space="space.100">
        <Text>Not checked yet.</Text>
        {state.draft?.candidates?.length ? (
          <Stack space="space.050">
            <Text><Strong>SOW clauses that look related</Strong></Text>
            {state.draft.candidates.map((c) => <Text key={c.id}>{c.exclusion ? 'Excluded? ' : ''}{clip(labelled(c), 140)}</Text>)}
          </Stack>
        ) : null}
        <Inline space="space.100">
          <Button appearance="primary" onClick={() => askAgent(state.issueKey, false)}>Check scope</Button>
        </Inline>
        <Text><Em>Or open Agents › Tollgate Scope Guard on this work item.</Em></Text>
      </Stack>
    );
  }

  const createCr = async () => {
    setBusy(true);
    const res = await invoke('createChangeRequest');
    setBusy(false);
    if (res.error) setError(res.error);
    await load();
  };

  const look = LOZENGE[v.verdict];
  return (
    <Stack space="space.150">
      <Inline space="space.100" alignBlock="center">
        <Lozenge appearance={look.appearance} isBold>{look.label}</Lozenge>
        {v.sowClauseId ? <Text>SOW clause {v.sowClauseId}{v.sowClauseHeading ? ` · ${v.sowClauseHeading}` : ''}</Text> : null}
      </Inline>
      {state.sowChanged ? (
        <SectionMessage appearance="warning" title="The SOW changed since this check">
          <Text>Check again before relying on this verdict.</Text>
        </SectionMessage>
      ) : null}
      {v.sowQuote ? <Quote label="SOW says">{v.sowQuote}</Quote> : null}
      <Quote label="Request says">{v.requestQuote}</Quote>
      <Text>{v.reasoning}</Text>
      {v.verdict === 'UNCLEAR' && v.clientQuestion ? <Text><Strong>Ask the client:</Strong> {v.clientQuestion}</Text> : null}
      {v.verdict === 'OUT_OF_SCOPE' ? (
        <Text><Strong>{v.billedHours} h · {v.amountText}</Strong> at {v.hourlyRate} {v.currency}/h</Text>
      ) : null}
      <Inline space="space.100">
        {v.verdict === 'OUT_OF_SCOPE' && !v.changeRequestKey ? (
          <Button appearance="primary" onClick={createCr} isDisabled={busy}>{busy ? 'Creating…' : 'Create change request'}</Button>
        ) : null}
        {v.changeRequestKey ? <Link href={`/browse/${v.changeRequestKey}`}>Change request {v.changeRequestKey}</Link> : null}
        <Button appearance="subtle" onClick={() => askAgent(state.issueKey, true)}>Check again</Button>
      </Inline>
      <Text><Em>Checked {new Date(v.checkedAt).toLocaleString()} against "{v.sowTitle}" v{v.sowVersion}</Em></Text>
    </Stack>
  );
};

ForgeReconciler.render(<App />);
