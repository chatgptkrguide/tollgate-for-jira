// Project settings > Tollgate (UI Kit). One form: SOW link, rate, currency, billing step.
// Uses UI Kit's useForm so typing does not round-trip through React state on every key.
import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box, Button, Form, FormFooter, FormSection, Heading, Inline, Label, SectionMessage, Stack, Text, Textfield,
  Checkbox, Spinner, List, ListItem, useForm,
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

const App = () => {
  const [initial, setInitial] = useState(null);
  useEffect(() => {
    invoke('load').then(({ config }) => setInitial({
      sowPageUrl: config.sowPageUrl ?? '',
      hourlyRate: String(config.hourlyRate),
      currency: config.currency,
      incrementHours: String(config.incrementHours),
      postComment: config.postComment !== false,
      autoDraft: config.autoDraft !== false,
    }));
  }, []);
  if (!initial) return <Spinner label="Loading settings" />;
  return (
    <Stack space="space.200">
      <Heading as="h2">Tollgate</Heading>
      <Text>Link the page that holds the agreed scope (SOW) for this project. Tollgate checks every request against it.</Text>
      <SettingsForm initial={initial} />
    </Stack>
  );
};

ForgeReconciler.render(<App />);
