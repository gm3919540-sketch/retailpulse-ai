import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { CopilotWorkspace, GrowthWorkspace, ConversationWorkspace } from './AIWorkspace';
import axios from 'axios';
import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  Megaphone,
  Sparkles,
  TrendingUp,
  BookOpen,
  MessagesSquare,
  Clock,
  ChartNoAxesCombined,
  Shield,
  Sun,
  Moon,
  RefreshCw,
  LogOut,
} from 'lucide-react';

import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import './workspace.css';
import { BulkImport } from './BulkImport';

import { Toaster, toast } from 'sonner';
import { BrowserRouter, useLocation, useNavigate } from 'react-router-dom';
const icons = [
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  Megaphone,
  Sparkles,
  TrendingUp,
  BookOpen,
  MessagesSquare,
  Clock,
  ChartNoAxesCombined,
  Shield,
];
const dateText = (v) => (v ? new Date(v).toLocaleString('en-IN') : '—');
const LazyGraph = lazy(() => import('./Graph'));
const LazyMarkdown = lazy(() => import('./Markdown'));
function Graph(p) {
  return (
    <Suspense fallback={<p>Loading chart…</p>}>
      <LazyGraph {...p} />
    </Suspense>
  );
}
function Markdown(p) {
  return (
    <Suspense fallback={<p>Loading response…</p>}>
      <LazyMarkdown {...p} />
    </Suspense>
  );
}
const pages = [
  'Overview',
  'Customers',
  'Products',
  'Orders',
  'Campaigns',
  'Copilot',
  'Growth',
  'Knowledge',
  'Conversations',
  'Jobs',
  'Analytics',
  'Team',
];
const money = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format((n || 0) / 100);
const field = (name, type = 'text', options) => ({ name, type, options });
function Form({ fields, onSubmit, label = 'Submit', busy }) {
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
function Table({ rows = [], cols, actions }) {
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

function CsvImport({ busy, onImport }) {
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
function JobProgress({ jobs = [] }) {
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
function ResultView({ result: r, page, customers }) {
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

function ChatWorkspace({
  conversations,
  selected,
  history,
  busy,
  onCreate,
  onOpen,
  onSend,
  onDelete,
}) {
  const [title, setTitle] = useState(''),
    [question, setQuestion] = useState('');
  const end = useRef(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [history, selected]);
  useEffect(() => setQuestion(''), [selected?.id]);
  return (
    <section className="grid md:grid-cols-[240px_minmax(0,1fr)] gap-5">
      <div className="space-y-3 min-w-0">
        <h2>Conversations</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onCreate(title.trim() || 'Business analysis');
            setTitle('');
          }}
        >
          <input
            aria-label="Conversation title"
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Conversation title"
          />
          <Button disabled={busy} className="w-full mt-2">
            New conversation
          </Button>
        </form>
        <div className="max-h-96 overflow-auto space-y-2">
          {conversations.map((c) => (
            <Button
              key={c.id}
              variant="outline"
              disabled={busy}
              className={
                'w-full text-left whitespace-normal ' +
                (selected?.id === c.id ? 'ring-2 ring-indigo-500' : '')
              }
              onClick={() => onOpen(c)}
            >
              {c.title}
            </Button>
          ))}
        </div>
      </div>
      <div className="min-w-0 flex flex-col gap-3">
        <h2>{selected?.title || 'Choose or create a conversation'}</h2>
        {selected && (
          <>
            <div className="max-h-[55vh] min-h-64 overflow-y-auto" aria-live="polite">
              {history.map((r, i) => (
                <article key={i}>
                  <div className="chat-question">
                    <small>You</small>
                    <p>{r.question}</p>
                  </div>
                  <div className="chat-answer">
                    <small>RetailPulse assistant</small>
                    <Markdown>{r.answer}</Markdown>
                  </div>
                  <details>
                    <summary>AI diagnostics</summary>
                    <p>Response time: {r.metrics?.answer_latency_ms ?? '—'} ms</p>
                    <pre>{JSON.stringify(r.metrics, null, 2)}</pre>
                  </details>
                </article>
              ))}
              {busy && <p role="status">Working on your request…</p>}
              <div ref={end} />
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (question.trim().length >= 3) {
                  onSend(question.trim());
                  setQuestion('');
                }
              }}
            >
              <textarea
                aria-label="Message"
                placeholder="Ask about your business…"
                maxLength={2000}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
              <div className="flex justify-between gap-2">
                <Button type="button" variant="outline" disabled={busy} onClick={onDelete}>
                  Delete conversation
                </Button>
                <Button disabled={busy || question.trim().length < 3}>Send</Button>
              </div>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
function App() {
  const location = useLocation(),
    navigate = useNavigate();
  const [token, T] = useState(''),
    [user, U] = useState(null),
    [page, P] = useState(
      pages.find((p) => '/' + p.toLowerCase() === location.pathname) || 'Overview',
    ),
    [dark, D] = useState(true),
    [busy, B] = useState(false),
    [error, E] = useState(''),
    [data, S] = useState({}),
    [result, R] = useState(null),
    [selected, C] = useState(null),
    [register, G] = useState(false);
  const [request, setRequest] = useState(null);
  const askConfirm = (message) => new Promise((resolve) => setRequest({ message, resolve }));
  const closeConfirm = (value) => {
    request?.resolve(value);
    setRequest(null);
  };
  const admin = user?.role === 'ADMIN';
  async function api(path, method = 'GET', body) {
    try {
      const res = await axios({
        url: '/api' + path,
        method,
        data: body,
        headers: token ? { Authorization: 'Bearer ' + token } : {},
      });
      return res.status === 204 ? null : res.data;
    } catch (e) {
      if (e.response?.status === 401 && token) {
        T('');
        U(null);
      }
      const detail = e.response?.data?.detail;
      throw Error(
        e.response?.status === 401
          ? token
            ? 'Your session has expired. Please sign in again.'
            : 'Incorrect email or password.'
          : !e.response
            ? 'Unable to connect to the server. Please try again.'
            : Array.isArray(detail)
              ? detail
                  .map(
                    (x) =>
                      `${x.loc?.at(-1)?.replaceAll('_', ' ') || 'Field'}: ${x.msg || 'Invalid value'}`,
                  )
                  .join('; ')
              : typeof detail === 'string'
                ? detail
                : 'Request failed. Please try again.',
      );
    }
  }
  async function run(fn) {
    B(true);
    E('');
    try {
      await fn();
    } catch (e) {
      E(e.message);
      toast.error(e.message);
    } finally {
      B(false);
    }
  }
  const paths = {
    Overview: ['customers', 'products', 'orders', 'segments', 'analytics/deliveries'],
    Customers: ['customers', 'segments'],
    Products: ['products'],
    Orders: ['orders', 'customers', 'products'],
    Campaigns: ['campaigns', 'customers', 'jobs'],
    Knowledge: ['knowledge/documents'],
    Conversations: ['conversations'],
    Jobs: ['jobs'],
    Analytics: ['analytics/deliveries'],
    Team: ['organization/users'],
  };
  async function load(p = page) {
    const entries = await Promise.all((paths[p] || []).map(async (k) => [k, await api('/' + k)]));
    S(Object.fromEntries(entries));
  }
  useEffect(() => {
    if (token)
      run(async () => {
        U(await api('/auth/me'));
        await load();
      });
  }, [token, page]);
  useEffect(() => {
    const p = pages.find((x) => '/' + x.toLowerCase() === location.pathname) || 'Overview';
    if (p !== page) {
      P(p);
      S({});
      R(null);
      C(null);
    }
  }, [location.pathname]);
  useEffect(() => {
    if (!['Jobs', 'Campaigns'].includes(page) || !token) return;
    const timer = setInterval(() => load(page).catch(() => {}), 5000);
    return () => clearInterval(timer);
  }, [page, token]);
  function nav(p) {
    navigate('/' + p.toLowerCase());
    P(p);
    S({});
    R(null);
    C(null);
    E('');
  }
  const act = (path, method, body, refresh = true) =>
    run(async () => {
      R(await api(path, method, body));
      if (method !== 'GET') toast.success('Request completed');
      if (refresh) await load();
    });
  const rows = (k) => data[k] || [];
  const opts = (k) => rows(k).map((x) => ({ value: x.id, label: x.name || x.email || x.id }));
  const channel = field('channel', 'text', ['email', 'sms', 'whatsapp']);
  const goal = field('goal', 'textarea');
  const question = field('question', 'textarea');
  const form = (fields, fn, label) => (
    <Form fields={fields} onSubmit={fn} label={label} busy={busy} />
  );
  const table = (k, cols, actions) => <Table rows={rows(k)} cols={cols} actions={actions} />;
  const btn = (label, fn) => (
    <button disabled={busy} onClick={fn}>
      {label}
    </button>
  );
  return (
    <div className={dark ? 'app dark' : 'app light'}>
      <ConfirmDialog request={request} onClose={closeConfirm} dark={dark} />
      <Toaster theme={dark ? 'dark' : 'light'} richColors />
      {!token ? (
        <div className="login">
          <h1>RetailPulse AI</h1>
          <p>Retail intelligence workspace</p>
          {form(
            [
              field('email', 'email'),
              field('password', 'password'),
              ...(register ? [field('organization_name')] : []),
            ],
            (d) =>
              run(async () => {
                if (register) {
                  await api('/auth/register', 'POST', d);
                  G(false);
                } else {
                  const r = await api('/auth/login', 'POST', d);
                  T(r.access_token);
                }
              }),
            register ? 'Create account' : 'Sign in',
          )}
          {btn(register ? 'Back to login' : 'Register', () => G(!register))}
          {error && <p role="alert">{error}</p>}
        </div>
      ) : (
        <>
          <aside className="flex flex-col gap-1">
            <h2>
              RetailPulse<span> AI</span>
            </h2>
            <small>INTELLIGENCE WORKSPACE</small>
            {pages
              .filter((p) => p !== 'Team' || admin)
              .map((p) => {
                const Icon = icons[pages.indexOf(p)];
                return (
                  <button
                    key={p}
                    className={'nav flex items-center gap-3 ' + (page === p ? 'active' : '')}
                    onClick={() => nav(p)}
                  >
                    <Icon size={18} />
                    {p}
                  </button>
                );
              })}
          </aside>
          <main className="flex-1 min-w-0 px-5 py-6 lg:px-10">
            <header className="flex flex-wrap justify-between items-center gap-4">
              <div>
                <small>WORKSPACE / {page.toUpperCase()}</small>
                <h1>{page}</h1>
              </div>
              <div>
                {btn(dark ? 'Light mode' : 'Dark mode', () => D(!dark))}{' '}
                {btn('Refresh', () => run(() => load()))}{' '}
                {btn('Sign out', () => {
                  T('');
                  U(null);
                  nav('Overview');
                })}
              </div>
            </header>
            <p className="muted">
              {user?.email} · {user?.role}
            </p>
            {busy && <p role="status">Working…</p>}
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            {page === 'Overview' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {[
                    [
                      'Lifetime revenue',
                      money(rows('segments').reduce((a, x) => a + x.monetary_minor, 0)),
                    ],
                    ['Customers (listed)', rows('customers').length],
                    ['Orders (listed)', rows('orders').length],
                    ['Products (listed)', rows('products').length],
                  ].map(([k, v]) => (
                    <motion.section
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      key={k}
                    >
                      <small>{k}</small>
                      <h2 className="text-3xl mt-3">{v}</h2>
                    </motion.section>
                  ))}
                </div>
                <section>
                  <h2>Customer segments</h2>
                  <Graph
                    donut
                    data={Object.entries(
                      rows('segments').reduce(
                        (a, x) => ({ ...a, [x.segment]: (a[x.segment] || 0) + 1 }),
                        {},
                      ),
                    ).map(([name, value]) => ({ name, value }))}
                  />
                  <h2>Low stock alerts</h2>
                  {rows('products')
                    .filter((x) => x.stock <= 10)
                    .map((x) => (
                      <p key={x.id} className="pill warn">
                        {x.name} · {x.stock} remaining
                      </p>
                    ))}
                </section>
              </>
            )}
            {page === 'Customers' && (
              <>
                <section>
                  <h2>Add customer</h2>
                  {form(
                    [field('name'), field('email', 'email'), field('phone')],
                    (d) => act('/customers', 'POST', { ...d, phone: d.phone || null }),
                    'Add',
                  )}
                  <CsvImport
                    busy={busy}
                    onImport={(csv_text) => act('/customers/import', 'POST', { csv_text })}
                  />
                </section>
                <section>
                  {
                    <Table
                      rows={rows('customers').map((c) => ({
                        ...c,
                        segment:
                          rows('segments').find((x) => x.customer_id === c.id)?.segment ||
                          'Unknown',
                      }))}
                      cols={[
                        'name',
                        'email',
                        'phone',
                        'segment',
                        'email_consent',
                        'sms_consent',
                        'whatsapp_consent',
                      ]}
                      actions={(r) => (
                        <div className="actions">
                          {['email', 'sms', 'whatsapp'].map((c) => (
                            <button
                              key={c}
                              disabled={busy}
                              onClick={() => {
                                if (
                                  r[c + '_consent'] ||
                                  confirm('Confirm documented customer consent for ' + c)
                                )
                                  act('/customers/' + r.id + '/consent', 'PATCH', {
                                    [c + '_consent']: !r[c + '_consent'],
                                  });
                              }}
                            >
                              {r[c + '_consent'] ? 'Revoke' : 'Grant'} {c}
                            </button>
                          ))}
                        </div>
                      )}
                    />
                  }
                </section>
              </>
            )}
            {page === 'Products' && (
              <>
                <BulkImport
                  kind="products"
                  busy={busy}
                  onImport={(csv_text) => act('/products/import', 'POST', { csv_text })}
                />
                <section>
                  {form(
                    [
                      field('name'),
                      field('sku'),
                      field('price_rupees', 'number'),
                      field('stock', 'number'),
                    ],
                    (d) => {
                      const { price_rupees, ...rest } = d;
                      act('/products', 'POST', {
                        ...rest,
                        price_minor: Math.round(price_rupees * 100),
                      });
                    },
                    'Add product (₹)',
                  )}
                </section>
                <section>
                  {table('products', ['name', 'sku', 'price_minor', 'stock'], (r) =>
                    btn('Set stock', () => {
                      const s = prompt('New stock', r.stock);
                      if (s !== null && /^\d+$/.test(s))
                        act('/products/' + r.id + '/stock', 'PATCH', { stock: Number(s) });
                    }),
                  )}
                </section>
              </>
            )}
            {page === 'Orders' && (
              <>
                <BulkImport
                  kind="orders"
                  busy={busy}
                  onImport={(csv_text) => act('/orders/import', 'POST', { csv_text })}
                />
                <section>
                  {form(
                    [
                      field('customer_id', 'text', opts('customers')),
                      field('product_id', 'text', opts('products')),
                      field('quantity', 'number'),
                    ],
                    (d) =>
                      act('/orders', 'POST', {
                        customer_id: d.customer_id,
                        items: [{ product_id: d.product_id, quantity: d.quantity }],
                      }),
                    'Create order',
                  )}
                </section>
                <section>
                  {
                    <Table
                      rows={rows('orders').map((x) => ({
                        ...x,
                        customer:
                          rows('customers').find((c) => c.id === x.customer_id)?.name ||
                          x.customer_id,
                      }))}
                      cols={['id', 'customer', 'purchased_on']}
                    />
                  }
                </section>
              </>
            )}
            {page === 'Campaigns' && (
              <>
                <section>
                  <h2>Generate campaign</h2>
                  {admin &&
                    form(
                      [goal, channel, field('workflow', 'text', ['Grounded', 'Standard'])],
                      (d) =>
                        act(
                          d.workflow === 'Grounded' ? '/grounded/campaigns' : '/campaigns',
                          'POST',
                          { goal: d.goal, channel: d.channel },
                        ),
                      'Generate draft',
                    )}
                </section>
                <section>
                  {table('campaigns', ['goal', 'channel', 'status'], (r) =>
                    btn('Inspect', () =>
                      run(async () => {
                        C(await api('/campaigns/' + r.id));
                        R(null);
                      }),
                    ),
                  )}
                </section>
                {selected && (
                  <section>
                    <h2>Campaign review</h2>
                    {!selected.drafts?.length && (
                      <p role="alert">
                        No eligible customers found. Check segment and marketing consent.
                      </p>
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
                            {rows('customers').find((c) => c.id === d.customer_id)?.name ||
                              'Customer'}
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
                              C(await api('/campaigns/' + selected.id));
                              await load();
                            }
                          }),
                        )}{' '}
                        {btn('Reject', () =>
                          run(async () => {
                            await api('/campaigns/' + selected.id + '/decision', 'POST', {
                              approve: false,
                            });
                            C(await api('/campaigns/' + selected.id));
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
                            E('Choose a future date and time, or leave blank to send now.');
                            return;
                          }
                          if (
                            await askConfirm(
                              'Queue campaign? Server configuration controls LIVE vs DRY_RUN.',
                            )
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
            )}
            {page === 'Copilot' && (
              <CopilotWorkspace
                busy={busy}
                result={result}
                Markdown={Markdown}
                onAsk={(question) => act('/copilot/ask', 'POST', { question }, false)}
              />
            )}
            {page === 'Growth' && (
              <GrowthWorkspace
                busy={busy}
                result={result}
                Markdown={Markdown}
                Graph={Graph}
                onAnalyze={(d) => act('/growth/analyze', 'POST', d, false)}
              />
            )}
            {page === 'Knowledge' && (
              <>
                <section>
                  {admin &&
                    form(
                      [field('file', 'file')],
                      (d) => {
                        const f = new FormData();
                        f.append('file', d.file);
                        act('/knowledge/documents', 'POST', f);
                      },
                      'Upload PDF / text',
                    )}
                  {form(
                    [question],
                    (d) => act('/knowledge/ask', 'POST', d, false),
                    'Ask knowledge base',
                  )}
                </section>
                <section>
                  {table(
                    'knowledge/documents',
                    ['source', 'chunks'],
                    admin
                      ? (r) =>
                          btn('Delete', async () => {
                            if (await askConfirm('Delete document?'))
                              act('/knowledge/documents/' + r.document_id, 'DELETE');
                          })
                      : null,
                  )}
                </section>
              </>
            )}
            {page === 'Conversations' && (
              <ConversationWorkspace
                Markdown={Markdown}
                conversations={rows('conversations')}
                selected={selected}
                history={Array.isArray(result) ? result : []}
                busy={busy}
                onCreate={(title) =>
                  run(async () => {
                    const c = await api('/conversations', 'POST', { title });
                    C(c);
                    R([]);
                    await load();
                  })
                }
                onOpen={(r) =>
                  run(async () => {
                    const h = await api('/conversations/' + r.id + '/messages');
                    C(r);
                    R(h);
                  })
                }
                onSend={(question) =>
                  run(async () => {
                    await api('/conversations/' + selected.id + '/messages', 'POST', { question });
                    R(await api('/conversations/' + selected.id + '/messages'));
                  })
                }
                onDelete={async () => {
                  if (await askConfirm('Permanently delete this conversation?'))
                    run(async () => {
                      await api('/conversations/' + selected.id, 'DELETE');
                      C(null);
                      R(null);
                      await load();
                    });
                }}
              />
            )}
            {page === 'Jobs' && (
              <section>
                <JobProgress jobs={rows('jobs')} />
                {table('jobs', ['id', 'mode', 'status', 'run_at'])}
              </section>
            )}
            {page === 'Analytics' && (
              <section>
                {table('analytics/deliveries', ['mode', 'status', 'count'])}
                <Graph
                  data={rows('analytics/deliveries').map((r) => ({
                    name: r.status,
                    value: r.count,
                  }))}
                />
              </section>
            )}
            {page === 'Team' && admin && (
              <section>
                {form(
                  [field('email', 'email'), field('password', 'password')],
                  (d) => act('/organization/staff', 'POST', d),
                  'Create staff',
                )}
                {table('organization/users', ['email', 'role'])}
              </section>
            )}
            {result !== null && !['Conversations', 'Copilot', 'Growth'].includes(page) && (
              <section>
                <h2>Result</h2>
                {Array.isArray(result) && page === 'Conversations' ? (
                  result.map((r, i) => (
                    <article key={i}>
                      <div className="chat-question">
                        <small>You</small>
                        <p>{r.question}</p>
                      </div>
                      <div className="chat-answer">
                        <small>RetailPulse assistant</small>
                        <Markdown>{r.answer}</Markdown>
                      </div>
                      <small>Response time: {r.metrics?.answer_latency_ms ?? '—'} ms</small>
                      <details>
                        <summary>AI diagnostics</summary>
                        <pre>{JSON.stringify(r.metrics, null, 2)}</pre>
                      </details>
                    </article>
                  ))
                ) : (
                  <>
                    <ResultView result={result} page={page} customers={rows('customers')} />
                    <details>
                      <summary>Technical response</summary>
                      <pre>{JSON.stringify(result, null, 2)}</pre>
                    </details>
                  </>
                )}
              </section>
            )}
          </main>
        </>
      )}
    </div>
  );
}
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
