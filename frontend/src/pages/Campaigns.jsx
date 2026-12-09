import React from 'react';
import { Markdown, JobProgress, field } from '../components/WorkspaceCommon';

export default function CampaignsPage({
  rows,
  form,
  act,
  table,
  btn,
  admin,
  goal,
  channel,
  selected,
  run,
  api,
  setSelected,
  setResult,
  load,
  askConfirm,
  setError,
}) {
  return (
    <>
      <section>
        <h2>Generate campaign</h2>
        {admin &&
          form(
            [goal, channel, field('workflow', 'text', ['Grounded', 'Standard'])],
            (d) =>
              act(d.workflow === 'Grounded' ? '/grounded/campaigns' : '/campaigns', 'POST', {
                goal: d.goal,
                channel: d.channel,
              }),
            'Generate draft',
          )}
      </section>
      <section>
        {table('campaigns', ['goal', 'channel', 'status'], (r) =>
          btn('Inspect', () =>
            run(async () => {
              setSelected(await api('/campaigns/' + r.id));
              setResult(null);
            }),
          ),
        )}
      </section>
      {selected && (
        <section>
          <h2>Campaign review</h2>
          {!selected.drafts?.length && (
            <p role="alert">No eligible customers found. Check segment and marketing consent.</p>
          )}
          <p>
            {selected.drafts?.length || 0} recipients · {selected.status}
          </p>
          <JobProgress jobs={rows('jobs').filter((j) => j.campaign_id === selected.id)} />
          <div className="space-y-3">
            {selected.drafts?.map((d, i) => (
              <article key={i}>
                <small>
                  Recipient {i + 1} ·{' '}
                  {rows('customers').find((c) => c.id === d.customer_id)?.name || 'Customer'}
                </small>
                <Markdown>{d.text}</Markdown>
              </article>
            ))}
          </div>
          <details>
            <summary>Campaign metadata</summary>
            <pre>{JSON.stringify(selected, null, 2)}</pre>
          </details>
          {admin && selected.status === 'DRAFT' && selected.drafts?.length > 0 && (
            <>
              {btn('Approve', () =>
                run(async () => {
                  if (await askConfirm('Approve these exact messages?')) {
                    await api('/campaigns/' + selected.id + '/decision', 'POST', {
                      approve: true,
                    });
                    setSelected(await api('/campaigns/' + selected.id));
                    await load();
                  }
                }),
              )}{' '}
              {btn('Reject', () =>
                run(async () => {
                  await api('/campaigns/' + selected.id + '/decision', 'POST', {
                    approve: false,
                  });
                  setSelected(await api('/campaigns/' + selected.id));
                  await load();
                }),
              )}
            </>
          )}
          {admin &&
            selected.status === 'APPROVED' &&
            form(
              [field('run_at', 'datetime-local')],
              async (d) => {
                if (d.run_at && new Date(d.run_at) <= new Date()) {
                  setError('Choose a future date and time, or leave blank to send now.');
                  return;
                }
                if (
                  await askConfirm('Queue campaign? Server configuration controls LIVE vs DRY_RUN.')
                )
                  act('/campaigns/' + selected.id + '/jobs', 'POST', {
                    run_at: d.run_at ? new Date(d.run_at).toISOString() : null,
                  });
              },
              'Queue / schedule',
            )}
          {btn('Delivery records', () =>
            act('/campaigns/' + selected.id + '/deliveries', 'GET', undefined, false),
          )}
        </section>
      )}
    </>
  );
}
