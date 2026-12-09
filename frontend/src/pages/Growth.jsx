import React from 'react';
import { Graph, Markdown } from '../components/WorkspaceCommon';
import { GrowthWorkspace } from '../AIWorkspace';

export default function GrowthPage({ act, busy, result }) {
  return (
    <GrowthWorkspace
      busy={busy}
      result={result}
      Markdown={Markdown}
      Graph={Graph}
      onAnalyze={(d) => act('/growth/analyze', 'POST', d, false)}
    />
  );
}
