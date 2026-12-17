// Project settings > Tollgate (UI Kit). One form: SOW link, rate, currency, billing step.
// Uses UI Kit's useForm so typing does not round-trip through React state on every key.
// React must stay in scope: the Forge bundler uses the classic JSX transform.
import React, { useEffect, useState } from 'react'; // eslint-disable-line no-unused-vars
import ForgeReconciler, {
  Box, Button, Form, FormFooter, FormSection, Heading, Inline, Label, SectionMessage, Stack, Text, Textfield,
  Checkbox, Spinner, List, ListItem, Link, useForm,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const SettingsForm = ({ initial }) => {
  const { handleSubmit, register, formState } = useForm({ defaultValues: initial });
  const [result, setResult] = useState(null);
  const save = async (values) => setResult(await invoke('save', values));

  return (
    <Form onSubmit={handleSubmit(save)}>
      <FormSection>
        <Stack space="space.200">
          <Box>
            <Label labelFor="sowPageUrl">SOW page link</Label>
            <Textfield {...register('sowPageUrl')} id="sowPageUrl" defaultValue={initial.sowPageUrl} placeholder="https://your-site.atlassian.net/wiki/spaces/…/pages/123456/SOW" />
          </Box>
          <Inline space="space.200">
            <Box>
              <Label labelFor="hourlyRate">Hourly rate</Label>
              <Textfield {...register('hourlyRate')} id="hourlyRate" defaultValue={initial.hourlyRate} pattern="[0-9]+([.][0-9]+)?" />
            </Box>
            <Box>
              <Label labelFor="currency">Currency</Label>
              <Textfield {...register('currency')} id="currency" defaultValue={initial.currency} />
            </Box>
            <Box>
              <Label labelFor="incrementHours">Billing step (hours)</Label>
              <Textfield {...register('incrementHours')} id="incrementHours" defaultValue={initial.incrementHours} pattern="[0-9]+([.][0-9]+)?" />
            </Box>
          </Inline>
          <Checkbox {...register('postComment')} defaultChecked={initial.postComment} label="Also post each verdict as a comment (everyone who can see the work item, including clients, will see the price)" />
          <Checkbox {...register('autoDraft')} defaultChecked={initial.autoDraft} label="On new work items, point out the SOW clauses that look related" />
          <Checkbox {...register('gateUnchecked')} defaultChecked={initial.gateUnchecked} label="Workflow rule: also hold work items nobody has checked yet (out-of-scope work without a change request is always held)" />
        </Stack>
      </FormSection>
      <FormFooter align="start">
        <Button appearance="primary" type="submit" isDisabled={formState.isSubmitting}>{formState.isSubmitting ? 'Checking the page…' : 'Save'}</Button>
      </FormFooter>
      {result && !result.ok ? <SectionMessage appearance="error"><Text>{result.error}</Text></SectionMessage> : null}
      {result?.ok ? (
        <SectionMessage appearance="success" title={`Linked "${result.preview.title}" (version ${result.preview.version})`}>
          <Text>Tollgate found {result.preview.clauseCount} clauses. The first ones:</Text>
          <List type="unordered">
            {result.preview.first.map((c) => <ListItem key={c.id}>{(c.text.startsWith(c.id) ? c.text : `${c.id} — ${c.text}`).slice(0, 120)}</ListItem>)}
          </List>
        </SectionMessage>
      ) : null}
    </Form>
  );
};

const SampleData = ({ onDone }) => {
  const [busy, setBusy] = useState(null);
  const [result, setResult] = useState(null);
  const run = async (kind) => {
    setBusy(kind);
    // A rejected call must not leave both buttons stuck on "Adding…".
    const r = await invoke('addSample', { kind }).catch((e) => ({ ok: false, error: `${e.message}. Reload the page and try again.` }));
    setBusy(null);
    setResult(r);
    if (r.ok) onDone();
  };
  return (
    <Stack space="space.100">
      <Heading as="h3">Try it with sample data</Heading>
      <Text>No scope document yet? Add a fictional one to Confluence, link it here and add its sample requests to this space.</Text>
      <Inline space="space.100" shouldWrap>
        <Button onClick={() => run('agency')} isDisabled={Boolean(busy)}>{busy === 'agency' ? 'Adding…' : 'Agency: client website SOW'}</Button>
        <Button onClick={() => run('team')} isDisabled={Boolean(busy)}>{busy === 'team' ? 'Adding…' : 'Team: quarterly roadmap plan'}</Button>
        <Button onClick={() => run('retainer')} isDisabled={Boolean(busy)}>{busy === 'retainer' ? 'Adding…' : 'Retainer: app maintenance'}</Button>
      </Inline>
      <Text size="small" color="color.text.subtle">The agency sample prices extra work for a client (6 requests). The team sample costs requests outside an agreed quarterly plan (12). The retainer sample checks a monthly maintenance contract (12). Each button links this space to its own sample page, so pressing the other one later re-links the space and older verdicts show as out of date.</Text>
      {result && !result.ok ? <SectionMessage appearance="error"><Text>{result.error}</Text></SectionMessage> : null}
      {result?.ok ? (
        <SectionMessage appearance="success" title={result.page.reused ? 'Sample SOW linked' : `Sample SOW created in "${result.page.space}"`}>
          <Text><Link href={result.page.url} openNewTab>{result.page.title}</Link></Text>
          <Text>{result.created.length ? `Added ${result.created.length} requests: ${result.created.map((c) => c.key).join(', ')}.` : 'The sample requests were already in this project.'} Open one and choose Agents, then Tollgate. Then press Check 5 requests not checked yet on the space's Tollgate tab to see the totals.</Text>
        </SectionMessage>
      ) : null}
    </Stack>
  );
};

const toInitial = (config) => ({
  sowPageUrl: config.sowPageUrl ?? '',
  hourlyRate: String(config.hourlyRate),
  currency: config.currency,
  incrementHours: String(config.incrementHours),
  postComment: config.postComment === true,
  autoDraft: config.autoDraft !== false,
  gateUnchecked: config.gateUnchecked !== false,
});

const App = () => {
  const [initial, setInitial] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const [sampleFirst, setSampleFirst] = useState(null);
  const load = () => invoke('load').then(({ config }) => {
    setSampleFirst((first) => (first === null ? !config.sowPageUrl : first));
    setInitial(toInitial(config));
    setFormKey((k) => k + 1);
  });
  useEffect(() => { load(); }, []);
  if (!initial) return <Spinner label="Loading settings" />;
  return (
    <Stack space="space.200">
      {/* Jira already shows the app name as the page title, so no heading of our own here. */}
      <Text>Tollgate checks every request in this space against the agreed scope (SOW) page in Confluence.</Text>
      {/* New users see the one-click sample first. The position is fixed at first load so the success message stays put. */}
      {sampleFirst ? <SampleData onDone={load} /> : null}
      <Stack space="space.100">
        <Heading as="h3">{sampleFirst ? 'Or link your own SOW' : 'SOW and rate'}</Heading>
        <SettingsForm key={formKey} initial={initial} />
      </Stack>
      {sampleFirst ? null : <SampleData onDone={load} />}
    </Stack>
  );
};

ForgeReconciler.render(<App />);
