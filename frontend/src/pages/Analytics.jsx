import React from 'react';
import { Graph } from '../components/WorkspaceCommon';

export default function AnalyticsPage({ rows, table }) {
  return (
    <section>
      {table('analytics/deliveries', ['mode', 'status', 'count'])}
      <Graph
        data={rows('analytics/deliveries').map((r) => ({
          name: r.status,
          value: r.count,
        }))}
      />
    </section>
  );
}
