import { Form, Table, ResultView, field } from './components/WorkspaceCommon';
import OverviewPage from './pages/Overview';
import CustomersPage from './pages/Customers';
import ProductsPage from './pages/Products';
import OrdersPage from './pages/Orders';
import CampaignsPage from './pages/Campaigns';
import CopilotPage from './pages/Copilot';
import GrowthPage from './pages/Growth';
import KnowledgePage from './pages/Knowledge';
import ConversationsPage from './pages/Conversations';
import JobsPage from './pages/Jobs';
import AnalyticsPage from './pages/Analytics';
import TeamPage from './pages/Team';
import React, { useState, useEffect } from 'react';
import { requestApi } from './api/client';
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
} from 'lucide-react';

import { ConfirmDialog } from '@/components/ConfirmDialog';

import { Toaster, toast } from 'sonner';
import { useLocation, useNavigate } from 'react-router-dom';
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
export default function App() {
  const location = useLocation(),
    navigate = useNavigate();
  const [token, setToken] = useState(''),
    [user, setUser] = useState(null),
    [page, setPage] = useState(
      pages.find((p) => '/' + p.toLowerCase() === location.pathname) || 'Overview',
    ),
    [dark, setDark] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [data, setData] = useState({}),
    [result, setResult] = useState(null),
    [selected, setSelected] = useState(null),
    [register, setRegister] = useState(false);
  const [request, setRequest] = useState(null);
  const askConfirm = (message) => new Promise((resolve) => setRequest({ message, resolve }));
  const closeConfirm = (value) => {
    request?.resolve(value);
    setRequest(null);
  };
  const admin = user?.role === 'ADMIN';
  function api(path, method = 'GET', body) {
    return requestApi(
      token,
      () => {
        setToken('');
        setUser(null);
      },
      path,
      method,
      body,
    );
  }
  async function run(fn) {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e.message);
      toast.error(e.message);
    } finally {
      setBusy(false);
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
    setData(Object.fromEntries(entries));
  }
  useEffect(() => {
    if (token)
      run(async () => {
        setUser(await api('/auth/me'));
        await load();
      });
  }, [token, page]);
  useEffect(() => {
    const p = pages.find((x) => '/' + x.toLowerCase() === location.pathname) || 'Overview';
    if (p !== page) {
      setPage(p);
      setData({});
      setResult(null);
      setSelected(null);
    }
  }, [location.pathname]);
  useEffect(() => {
    if (!['Jobs', 'Campaigns'].includes(page) || !token) return;
    const timer = setInterval(() => load(page).catch(() => {}), 5000);
    return () => clearInterval(timer);
  }, [page, token]);
  function nav(p) {
    navigate('/' + p.toLowerCase());
    setPage(p);
    setData({});
    setResult(null);
    setSelected(null);
    setError('');
  }
  const act = (path, method, body, refresh = true) =>
    run(async () => {
      setResult(await api(path, method, body));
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
                  setRegister(false);
                } else {
                  const r = await api('/auth/login', 'POST', d);
                  setToken(r.access_token);
                }
              }),
            register ? 'Create account' : 'Sign in',
          )}
          {btn(register ? 'Back to login' : 'Register', () => setRegister(!register))}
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
                {btn(dark ? 'Light mode' : 'Dark mode', () => setDark(!dark))}{' '}
                {btn('Refresh', () => run(() => load()))}{' '}
                {btn('Sign out', () => {
                  setToken('');
                  setUser(null);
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
            {page === 'Overview' && <OverviewPage rows={rows} />}
            {page === 'Customers' && (
              <CustomersPage rows={rows} form={form} act={act} busy={busy} />
            )}
            {page === 'Products' && (
              <ProductsPage form={form} act={act} busy={busy} table={table} btn={btn} />
            )}
            {page === 'Orders' && (
              <OrdersPage rows={rows} form={form} act={act} busy={busy} opts={opts} />
            )}
            {page === 'Campaigns' && (
              <CampaignsPage
                rows={rows}
                form={form}
                act={act}
                table={table}
                btn={btn}
                admin={admin}
                goal={goal}
                channel={channel}
                selected={selected}
                run={run}
                api={api}
                setSelected={setSelected}
                setResult={setResult}
                load={load}
                askConfirm={askConfirm}
                setError={setError}
              />
            )}
            {page === 'Copilot' && (
              <CopilotPage act={act} busy={busy} question={question} result={result} />
            )}
            {page === 'Growth' && <GrowthPage act={act} busy={busy} result={result} />}
            {page === 'Knowledge' && (
              <KnowledgePage
                form={form}
                act={act}
                table={table}
                btn={btn}
                admin={admin}
                question={question}
                askConfirm={askConfirm}
              />
            )}
            {page === 'Conversations' && (
              <ConversationsPage
                rows={rows}
                busy={busy}
                question={question}
                selected={selected}
                result={result}
                run={run}
                api={api}
                setSelected={setSelected}
                setResult={setResult}
                load={load}
                askConfirm={askConfirm}
              />
            )}
            {page === 'Jobs' && <JobsPage rows={rows} table={table} />}
            {page === 'Analytics' && <AnalyticsPage rows={rows} table={table} />}
            {page === 'Team' && admin && <TeamPage form={form} act={act} table={table} />}
            {result !== null && !['Conversations', 'Copilot', 'Growth'].includes(page) && (
              <section>
                <h2>Result</h2>
                <ResultView result={result} page={page} customers={rows('customers')} />
                <details>
                  <summary>Technical response</summary>
                  <pre>{JSON.stringify(result, null, 2)}</pre>
                </details>
              </section>
            )}
          </main>
        </>
      )}
    </div>
  );
}
