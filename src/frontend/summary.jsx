// Tollgate project page (UI Kit): what came in, what was extra, and how much extra work has no change request yet.
// React must stay in scope: the Forge bundler uses the classic JSX transform.
import React, { useEffect, useRef, useState } from 'react'; // eslint-disable-line no-unused-vars
import ForgeReconciler, {
  Box, Button, DynamicTable, Heading, Inline, Link, Lozenge, SectionMessage, Spinner, Stack, Text,
} from '@forge/react';
import { invoke, rovo } from '@forge/bridge';

const LOZENGE = {
  IN_SCOPE: { appearance: 'success', label: 'In scope' },
  OUT_OF_SCOPE: { appearance: 'removed', label: 'Out of scope' },
  UNCLEAR: { appearance: 'moved', label: 'Unclear' },
};
const PERIODS = [7, 30, 90];
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const money = (amount, currency) => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);

const head = {
  cells: [
    { key: 'key', content: 'Work item', isSortable: true },
    { key: 'summary', content: 'Request', shouldTruncate: true },
    { key: 'verdict', content: 'Verdict', isSortable: true },
    { key: 'clause', content: 'Clause' },
    { key: 'amount', content: 'Extra', isSortable: true },
    { key: 'cr', content: 'Change request' },
  ],
};

// The one number that matters first; the empty cases say what to do next instead of sounding finished.
function headline({ total, unchecked, outOfScope, notBilled }) {
  if (!total) return 'No requests in this period yet';
  if (unchecked.length === total) return 'Nothing checked yet: check a work item to see totals';
  if (notBilled.count) return `${notBilled.amountText} of extra work is not billed yet`;
  if (outOfScope.count) return unchecked.length ? 'All extra work found so far has a change request' : 'All extra work has a change request';
  return 'No out-of-scope work found so far';
}

// Hands the unchecked requests to the agent, which checks up to five and ends with one table.
const checkUnchecked = (projectKey) => {
  try {
    rovo.open({
      type: 'forge',
      agentKey: 'tollgate-agent',
      agentName: 'Tollgate',
      prompt: `Check the requests in ${projectKey} that are not checked yet`,
    });
  } catch {
    // Rovo is off on this site: the button simply does nothing.
  }
};

// Asks the agent to turn the unclear requests into clauses for the next agreement.
const proposeClauses = (projectKey) => {
  try {
    rovo.open({
      type: 'forge',
      agentKey: 'tollgate-agent',
      agentName: 'Tollgate',
      prompt: `Where is the agreement for ${projectKey} unclear? Propose a clause for each gap`,
    });
  } catch {
    // Rovo is off on this site.
  }
};

// Requests the agreement could not decide, grouped by clause, with the clause the agent proposed for each group.
const Gaps = ({ projectKey, rovoOn }) => {
  const [gaps, setGaps] = useState(null);
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(null);
  const poll = useRef(null);
  useEffect(() => () => clearInterval(poll.current), []);
  const load = () => invoke('getGaps').then((r) => { if (r && !r.error) setGaps(r); return r; }).catch(() => null);
  useEffect(() => { load(); }, []);

  if (!gaps || !gaps.gaps.length) return null;
  const count = gaps.gaps.reduce((n, g) => n + g.keys.length, 0);
  const proposalFor = (g) => gaps.proposals.find((p) => p.issueKeys.some((k) => g.keys.includes(k)));

  const follow = () => {
    proposeClauses(projectKey);
    const before = gaps.proposals.length;
    let tries = 0;
    clearInterval(poll.current);
    setBusy(true);
    setTimeout(() => setBusy(false), 60000);
    poll.current = setInterval(async () => {
      tries += 1;
      const next = await load();
      if (tries >= 30 || (next?.proposals?.length ?? 0) >= before + gaps.gaps.length) { clearInterval(poll.current); setBusy(false); }
    }, 6000);
  };
  const makePage = async () => {
    setBusy(true);
    const r = await invoke('draftAmendment').catch((e) => ({ error: e.message }));
    setPage(r);
    setBusy(false);
  };

  return (
    <Stack space="space.150">
      <Heading as="h2">Where the agreement is silent</Heading>
      <Text>{`${plural(count, 'request')} in the last ${gaps.days} days could not be decided from the agreement, so each one needed a question before work could start. A clause in the next agreement would settle them.`}</Text>
      {gaps.gaps.map((g) => {
        const p = proposalFor(g);
        return (
          <Stack key={g.clauseId ?? 'none'} space="space.050">
            <Text weight="bold">{`${g.clauseId ? `Clause ${g.clauseId}${g.heading ? ` · ${g.heading}` : ''}` : 'No clause covers it'}: ${plural(g.keys.length, 'request')}`}</Text>
            <Text size="small" color="color.text.subtle">{g.requests.map((r) => `${r.key} ${r.summary}`).join(' · ')}</Text>
            {p ? (
              <Inline space="space.100" alignBlock="start">
                <Lozenge appearance="new">Proposed clause</Lozenge>
                <Text>{p.proposedClause}</Text>
              </Inline>
            ) : null}
          </Stack>
        );
      })}
      <Inline space="space.100" shouldWrap>
        {rovoOn ? <Button onClick={follow} isDisabled={busy}>{busy ? 'Drafting: proposals appear here as they are saved' : gaps.proposals.length ? 'Propose again with Tollgate' : 'Propose clauses with Tollgate'}</Button> : null}
        {gaps.proposals.length ? <Button appearance="subtle" onClick={makePage} isDisabled={busy}>Put the proposals on a Confluence page</Button> : null}
      </Inline>
      {page?.error ? <Text color="color.text.danger">{page.error}</Text> : null}
      {page?.url ? <Text>{page.created ? 'Created ' : 'Already created today: '}<Link href={page.url} openNewTab>{page.title}</Link></Text> : null}
    </Stack>
  );
};

const App = () => {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [watching, setWatching] = useState(false);
  const [rovoOn, setRovoOn] = useState(false);
  useEffect(() => {
    Promise.resolve(rovo.isEnabled()).then((on) => setRovoOn(on !== false)).catch(() => setRovoOn(false));
  }, []);
  const timer = useRef(null);
  useEffect(() => () => clearInterval(timer.current), []);

  // After handing requests to the agent, follow the verdicts in as they are saved (up to 4 minutes).
  const checkAndFollow = () => {
    checkUnchecked(data.projectKey);
    const target = (data.guard?.checked ?? 0) + Math.min(5, data.unchecked.length);
    let tries = 0;
    clearInterval(timer.current);
    setWatching(true);
    // Give the button back after a minute in case Rovo was closed without confirming; the tab keeps listening.
    setTimeout(() => setWatching(false), 60000);
    timer.current = setInterval(async () => {
      tries += 1;
      const next = await invoke('getSummary', { days }).catch(() => null);
      if (next && !next.error) setData(next);
      if (tries >= 40 || (next?.guard?.checked ?? 0) >= target) {
        clearInterval(timer.current);
        setWatching(false);
      }
    }, 6000);
  };

  useEffect(() => {
    setData(null);
    invoke('getSummary', { days }).then((r) => (r?.error ? setError(r.error) : setData(r))).catch((e) => setError(e.message));
  }, [days]);

  if (error) return <SectionMessage appearance="error" title="Tollgate could not load"><Text>{error}</Text></SectionMessage>;
  if (!data) return <Spinner label="Adding up scope verdicts" />;

  if (!data.configured) {
    return (
      <SectionMessage appearance="information" title="Tollgate is not set up for this space">
        <Text>A space admin links the agreed scope page in Space settings › Apps › Tollgate. A sample can be added there in one click.</Text>
      </SectionMessage>
    );
  }

  const { outOfScope, notBilled, currency } = data;
  const rows = data.rows.map((r) => ({
    key: r.key,
    cells: [
      { key: r.key, content: <Link href={`/browse/${r.key}`}>{r.key}</Link> },
      { key: `${r.key}-s`, content: r.summary },
      {
        key: r.verdict ?? 'ZZ',
        content: r.verdict ? <Lozenge appearance={LOZENGE[r.verdict].appearance}>{LOZENGE[r.verdict].label}</Lozenge> : <Text color="color.text.subtlest">Not checked</Text>,
      },
      { key: `${r.key}-c`, content: r.sowClauseId ?? '' },
      { key: r.amount ?? -1, content: r.amount != null ? `${money(r.amount, currency)} · ${r.billedHours} h` : '' },
      { key: `${r.key}-cr`, content: r.changeRequestKey ? <Link href={`/browse/${r.changeRequestKey}`}>{r.changeRequestKey}</Link> : '' },
    ],
  }));

  return (
    <Stack space="space.300">
      <Stack space="space.100">
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <Text color="color.text.subtle">Requests from the last</Text>
          {PERIODS.map((d) => (
            <Button key={d} appearance={d === days ? 'primary' : 'subtle'} spacing="compact" onClick={() => setDays(d)}>{`${d} days`}</Button>
          ))}
        </Inline>
        {data.sowPageUrl ? (
          <Text size="small" color="color.text.subtle">Checked against <Link href={data.sowPageUrl} openNewTab>{data.sowTitle ?? 'the agreed scope'}</Link></Text>
        ) : null}
      </Stack>

      {/* The one number that matters: extra work with a verdict but no change request, which is still being given away. */}
      <Stack space="space.050">
        <Heading as="h1">{headline(data)}</Heading>
        <Text>
          {[
            `${plural(outOfScope.count, 'request')} out of scope (${outOfScope.hours} h, ${outOfScope.amountText})${notBilled.count ? `, ${notBilled.count} without a change request` : ''}`,
            `${data.inScope} in scope`,
            `${data.unclear.length} unclear`,
            data.unchecked.length ? `${data.unchecked.length} not checked yet` : null,
          ].filter(Boolean).join(' · ')}
          {`. ${plural(data.total, 'request')} in this period.`}
        </Text>
        {data.unclear.length ? <Text size="small" color="color.text.subtle">Unclear requests need a question to the requester before anyone starts work: {data.unclear.join(', ')}.</Text> : null}
        {data.guard?.checked ? (
          <Text size="small" color="color.text.subtle">
            {`All ${plural(data.guard.checked, 'verdict')} here passed Tollgate's word-for-word quote check before saving${data.guard.sentBack ? `; it sent ${plural(data.guard.sentBack, 'draft')} back to the agent first` : ''}.`}
          </Text>
        ) : null}
        {data.unchecked.length && data.configured && rovoOn ? (
          <Box>
            <Button onClick={checkAndFollow} isDisabled={watching}>{watching ? 'Checking: this tab updates as verdicts are saved' : `Check ${plural(Math.min(data.unchecked.length, 5), 'request')} not checked yet`}</Button>
          </Box>
        ) : null}
      </Stack>

      <Box>
        <DynamicTable head={head} rows={rows} rowsPerPage={20} emptyView={`No requests in the last ${days} days.`} />
      </Box>
      {data.truncated ? <Text size="small" color="color.text.subtle">Showing the newest 100 requests.</Text> : null}
      <Gaps projectKey={data.projectKey} rovoOn={rovoOn} />
    </Stack>
  );
};

ForgeReconciler.render(<App />);
