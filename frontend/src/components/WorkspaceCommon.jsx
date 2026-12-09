import React, { useState, lazy, Suspense } from 'react';
import { toast } from 'sonner';
export const dateText = (v) => (v ? new Date(v).toLocaleString('en-IN') : '—');
const LazyGraph = lazy(() => import('../Graph'));
const LazyMarkdown = lazy(() => import('../Markdown'));
export function Graph(p) {
  return (
    <Suspense fallback={<p>Loading chart…</p>}>
      <LazyGraph {...p} />
    </Suspense>
  );
}
export function Markdown(p) {
  return (
    <Suspense fallback={<p>Loading response…</p>}>
      <LazyMarkdown {...p} />
    </Suspense>
  );
}
export const money = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format((n || 0) / 100);
export const field = (name, type = 'text', options) => ({ name, type, options });
export function Form({ fields, onSubmit, label = 'Submit', busy }) {
  return (
    <form
      className="flex flex-wrap items-end gap-4 my-4"
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        onSubmit(
          Object.fromEntries(
            fields.map((f) => [
              f.name,
              f.type === 'number'
                ? Number(d.get(f.name))
                : f.type === 'checkbox'
                  ? d.has(f.name)
                  : f.type === 'file'
                    ? d.get(f.name)
                    : d.get(f.name),
            ]),
          ),
        );
      }}
    >
      {fields.map((f) => (
        <label className="flex flex-col gap-2 flex-1 min-w-36 text-sm" key={f.name}>
          {f.name.replaceAll('_', ' ')}
          {f.options ? (
            <select name={f.name} required>
              {f.options.map((o) => (
                <option key={o.value ?? o} value={o.value ?? o}>
                  {o.label ?? o}
                </option>
              ))}
            </select>
          ) : f.type === 'textarea' ? (
            <textarea name={f.name} required />
          ) : (
            <input
              name={f.name}
              type={f.type}
              required={!['checkbox', 'datetime-local'].includes(f.type) && f.name !== 'phone'}
              minLength={f.name === 'password' && label !== 'Sign in' ? 12 : undefined}
              min={
                f.type === 'number'
                  ? f.name === 'quantity' || f.name === 'days'
                    ? 1
                    : 0
                  : undefined
              }
              accept={f.type === 'file' ? '.pdf,.txt' : undefined}
              step={f.name === 'price_rupees' ? '0.01' : undefined}
            />
          )}
        </label>
      ))}
      <button disabled={busy}>{label}</button>
    </form>
  );
}
export function Table({ rows = [], cols, actions }) {
  const [query, Q] = useState('');
  const filtered = rows.filter((r) =>
    cols.some((c) =>
      String(r[c] ?? '')
        .toLowerCase()
        .includes(query.toLowerCase()),
    ),
  );
  return (
    <div className="overflow-x-auto">
      <input
        className="mb-4 max-w-xs"
        placeholder="Search records…"
        value={query}
        onChange={(e) => Q(e.target.value)}
      />
      <table className="w-full text-sm text-left">
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c}>{c.replaceAll('_', ' ')}</th>
            ))}
            {actions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {filtered.map((r, i) => (
            <tr key={r.id || i}>
              {cols.map((c) => (
                <td key={c}>
                  {c.endsWith('_minor') ? (
                    money(r[c])
                  ) : typeof r[c] === 'boolean' ? (
                    <span className={'pill ' + (r[c] ? 'good' : 'neutral')}>
                      {r[c] ? 'Granted' : 'Not granted'}
                    </span>
                  ) : c === 'status' || c === 'role' || c === 'mode' ? (
                    <span
                      className={
                        'pill ' +
                        (['APPROVED', 'COMPLETED', 'SIMULATED', 'SUBMITTED'].includes(r[c])
                          ? 'good'
                          : ['UNKNOWN', 'NEEDS_REVIEW', 'REJECTED'].includes(r[c])
                            ? 'warn'
                            : 'neutral')
                      }
                    >
                      {r[c]}
                    </span>
                  ) : ['created_at', 'run_at'].includes(c) ? (
                    dateText(r[c])
                  ) : (
                    String(r[c] ?? '—')
                  )}
                </td>
              ))}
              {actions && <td>{actions(r)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {!filtered.length && <p>No matching records</p>}
    </div>
  );
}

export function CsvImport({ busy, onImport }) {
  const [csv, setCsv] = useState('');
  return (
    <div className="space-y-3">
      <h2>Import customers</h2>
      <p>
        Upload a CSV with name, email and optional phone. Imported customers start without marketing
        consent.
      </p>
      <a
        download="customers-template.csv"
        href={
          'data:text/csv;charset=utf-8,' +
          encodeURIComponent('name,email,phone\nExample Customer,customer@example.com,\n')
        }
      >
        Download CSV template
      </a>
      <label>
        Choose CSV file
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) {
              if (f.size > 2000000) {
                toast.error('Choose a CSV smaller than 2 MB');
                return;
              }
              setCsv(await f.text());
            }
          }}
        />
      </label>
      <label>
        CSV content
        <textarea
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          placeholder="name,email,phone"
        />
      </label>
      {csv && (
        <details open>
          <summary>Raw file preview (first six lines)</summary>
          <pre>{csv.split(/\r?\n/).slice(0, 6).join('\n')}</pre>
        </details>
      )}
      <button disabled={busy || !csv.trim()} onClick={() => onImport(csv)}>
        Import CSV
      </button>
    </div>
  );
}
export function JobProgress({ jobs = [] }) {
  return (
    <div className="space-y-3">
      {jobs.map((j) => (
        <article key={j.id}>
          <div className="flex flex-wrap gap-3 items-center">
            <strong>{j.status}</strong>
            <span className="pill neutral">{j.mode === 'DRY_RUN' ? 'Simulation' : j.mode}</span>
            <small>Scheduled: {dateText(j.run_at)} (local time)</small>
          </div>
          <div className="flex flex-wrap gap-2 my-3">
            {['QUEUED', 'RUNNING', 'COMPLETED'].map((step, i) => (
              <span key={step} className={'pill ' + (j.status === step ? 'good' : 'neutral')}>
                {step}
              </span>
            ))}
          </div>
          {j.status === 'FAILED' && (
            <p role="alert">Job failed. Inspect delivery records before retrying.</p>
          )}
          <small>
            Updates every 5 seconds while this page is open. Completed means processing finished,
            not confirmed delivery.
          </small>
        </article>
      ))}
    </div>
  );
}
export function ResultView({ result: r, page, customers }) {
  if (!r) return null;
  if (r.strategy && r.evidence) {
    const e = r.evidence || {},
      a = e.get_sales_report || {},
      segments = e.get_customer_segments || {};
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            ['Revenue', money(a.revenue_minor)],
            ['Orders', a.orders ?? '—'],
            ['Customers', Object.values(segments).reduce((a, b) => a + b, 0)],
            ['Yet to purchase', segments['No purchases'] || 0],
          ].map(([k, v]) => (
            <article key={k}>
              <small>{k}</small>
              <h2>{v}</h2>
            </article>
          ))}
        </div>
        <h3>Business summary</h3>
        <Markdown>{r.strategy.summary}</Markdown>
        <h3>Recommended actions</h3>
        {(r.strategy.recommendations || []).map((x, i) => (
          <p key={i}>• {x}</p>
        ))}
        <h3>Inventory insights</h3>
        <Table rows={e.get_low_stock_products || []} cols={['name', 'stock']} />
        <h3>Suggested email</h3>
        <article>
          <Markdown>{r.strategy.email_draft}</Markdown>
        </article>
        <p>Human review required. Verify stock, consent and offers before use.</p>
        <p>AI review: {r.review?.passed ? 'Passed' : 'Needs attention'}</p>
        {r.review?.issues?.map((x, i) => (
          <p key={i}>{String(x)}</p>
        ))}
      </div>
    );
  }
  if (r.run_at && r.status) return <JobProgress jobs={[r]} />;
  if (Array.isArray(r) && page === 'Campaigns')
    return (
      <Table
        rows={r.map((x) => ({
          ...x,
          customer: customers.find((c) => c.id === x.customer_id)?.name || 'Customer',
        }))}
        cols={['customer', 'mode', 'status']}
      />
    );
  return (
    <div>
      {r.answer && <Markdown>{r.answer}</Markdown>}
      {r.sources?.length > 0 && (
        <>
          <h3>Sources</h3>
          {r.sources.map((x, i) => (
            <article key={i}>
              <strong>
                {x.source || 'Document'} · Page {x.page ?? '—'}
              </strong>
              <details>
                <summary>Source excerpt</summary>
                <p>{x.text}</p>
              </details>
            </article>
          ))}
        </>
      )}
      {r.content && (
        <Markdown>{typeof r.content === 'string' ? r.content : r.content.text || ''}</Markdown>
      )}
      {r.campaign_id && (
        <p>Campaign draft created. Inspect it in the campaign list before approval.</p>
      )}
    </div>
  );
}
