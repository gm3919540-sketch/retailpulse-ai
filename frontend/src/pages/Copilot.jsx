import React from 'react';
import { Markdown } from '../components/WorkspaceCommon';
import { CopilotWorkspace } from '../AIWorkspace';

export default function CopilotPage({ act, busy, question, result }) {
  return (
    <CopilotWorkspace
      busy={busy}
      result={result}
      Markdown={Markdown}
      onAsk={(question) => act('/copilot/ask', 'POST', { question }, false)}
    />
  );
}
