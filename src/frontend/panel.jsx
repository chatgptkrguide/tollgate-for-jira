// Issue panel (UI Kit). Spike: one button that opens Rovo chat with the Tollgate agent
// and a prompt naming this work item, to test rovo.open from a Jira surface.
import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Button, Stack, Text } from '@forge/react';
import { rovo, view } from '@forge/bridge';

const App = () => {
  const [issueKey, setIssueKey] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    view.getContext().then((ctx) => setIssueKey(ctx.extension?.issue?.key ?? null));
  }, []);

  const openAgent = async () => {
    try {
      await rovo.open({
        type: 'forge',
        agentKey: 'tollgate-agent',
        agentName: 'Tollgate Scope Guard',
        prompt: `Read ${issueKey} and summarize the request.`,
      });
      setMessage('Rovo chat opened.');
    } catch (err) {
      setMessage(`Could not open Rovo: ${err.message}`);
    }
  };

  return (
    <Stack space="space.100">
      <Text>Work item: {issueKey ?? 'loading…'}</Text>
      <Button appearance="primary" onClick={openAgent} isDisabled={!issueKey}>
        Ask Tollgate
      </Button>
      {message ? <Text>{message}</Text> : null}
    </Stack>
  );
};

ForgeReconciler.render(<App />);
