// Project settings > Tollgate (UI Kit). One form: SOW link, rate, currency, billing step.
// Uses UI Kit's useForm so typing does not round-trip through React state on every key.
import React, { useEffect, useState } from 'react';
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
              <Textfield {...register('hourlyRate')} id="hourlyRate" type="number" defaultValue={initial.hourlyRate} />
            </Box>
            <Box>
              <Label labelFor="currency">Currency</Label>
              <Textfield {...register('currency')} id="currency" defaultValue={initial.currency} />
            </Box>
            <Box>
              <Label labelFor="incrementHours">Billing step (hours)</Label>
              <Textfield {...register('incrementHours')} id="incrementHours" type="number" defaultValue={initial.incrementHours} />
            </Box>
          </Inline>
          <Checkbox {...register('postComment')} defaultChecked={initial.postComment} label="Post each verdict as a comment on the work item" />
          <Checkbox {...register('autoDraft')} defaultChecked={initial.autoDraft} label="On new work items, point out the SOW clauses that look related" />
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
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const run = async () => {
    setBusy(true);
    const r = await invoke('addSample');
    setBusy(false);
    setResult(r);
    if (r.ok) onDone();
  };
  return (
    <Stack space="space.100">
      <Heading as="h3">Try it with sample data</Heading>
      <Text>No SOW yet? Add a fictional one (Brightline Academy: a website and paid video lessons) to Confluence, link it here and add six client requests to this project.</Text>
      <Box>
        <Button onClick={run} isDisabled={busy}>{busy ? 'Adding sample data…' : 'Add sample SOW and requests'}</Button>
      </Box>
      {result && !result.ok ? <SectionMessage appearance="error"><Text>{result.error}</Text></SectionMessage> : null}
      {result?.ok ? (
        <SectionMessage appearance="success" title={result.page.reused ? 'Sample SOW linked' : `Sample SOW created in "${result.page.space}"`}>
          <Text><Link href={result.page.url} openNewTab>{result.page.title}</Link></Text>
          <Text>{result.created.length ? `Added ${result.created.length} requests: ${result.created.map((c) => c.key).join(', ')}.` : 'The sample requests were already in this project.'} Open one and choose Agents, then Tollgate Scope Guard.</Text>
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
  postComment: config.postComment !== false,
  autoDraft: config.autoDraft !== false,
});

const App = () => {
  const [initial, setInitial] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const load = () => invoke('load').then(({ config }) => { setInitial(toInitial(config)); setFormKey((k) => k + 1); });
  useEffect(() => { load(); }, []);
  if (!initial) return <Spinner label="Loading settings" />;
  return (
    <Stack space="space.200">
      <Heading as="h2">Tollgate</Heading>
      <Text>Link the page that holds the agreed scope (SOW) for this project. Tollgate checks every request against it.</Text>
      <SettingsForm key={formKey} initial={initial} />
      <SampleData onDone={load} />
    </Stack>
  );
};

ForgeReconciler.render(<App />);
