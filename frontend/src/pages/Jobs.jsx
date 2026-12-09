import React from 'react';
import { JobProgress } from '../components/WorkspaceCommon';

export default function JobsPage({ rows, table }) {
  return (
    <section>
      <JobProgress jobs={rows('jobs')} />
      {table('jobs', ['id', 'mode', 'status', 'run_at'])}
    </section>
  );
}
