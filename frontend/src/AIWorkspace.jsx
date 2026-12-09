import React, { useState } from 'react';
import {
  Sparkles,
  Send,
  TrendingUp,
  Users,
  Package,
  ShoppingCart,
  ArrowUpRight,
  MessageSquare,
  Plus,
  Trash2,
  PanelLeft,
  Copy,
  LoaderCircle,
  ShieldCheck,
  Mail,
  BarChart3,
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs as TabsRoot, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
const prompts = [
  'Summarize sales for the last 30 days',
  'Which products need restocking?',
  'Which customers are at risk?',
  'Identify my best-selling products',
];
const money = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format((n || 0) / 100);
function Heading({ icon: Icon, title, description }) {
  return (
    <div className="flex items-center gap-3">
      <div className="rp-icon">
        <Icon size={22} />
      </div>
      <div>
        <h2 className="!mb-0">{title}</h2>
        <small>{description}</small>
      </div>
    </div>
  );
}
function Composer({ value, setValue, onSubmit, busy, label = 'Send', max = 1000 }) {
  return (
    <form
      className="rp-composer"
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim().length >= 3 && !busy) onSubmit(value.trim());
      }}
    >
      <Textarea
        aria-label="Message"
        maxLength={max}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Ask about your business…"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            if (value.trim().length >= 3 && !busy) onSubmit(value.trim());
          }
        }}
      />
      <div className="flex justify-between items-center gap-2">
        <small>
          {value.length}/{max} · Shift+Enter for new line
        </small>
        <Button disabled={busy || value.trim().length < 3}>
          {busy ? <LoaderCircle className="animate-spin" size={16} /> : <Send size={16} />} {label}
        </Button>
      </div>
    </form>
  );
}
export function CopilotWorkspace({ busy, result, onAsk, Markdown }) {
  const [q, Q] = useState(''),
    [last, L] = useState('');
  const ask = (x) => {
    L(x);
    onAsk(x);
  };
  return (
    <div className="rp-ai-grid">
      <Card>
        <CardHeader>
          <Heading
            icon={Sparkles}
            title="Business copilot"
            description="Ask questions using your retail data"
          />
        </CardHeader>
        <CardContent className="space-y-4">
          {last && <div className="rp-user">{last}</div>}
          {busy ? (
            <div role="status" className="rp-answer">
              Analyzing business data…
            </div>
          ) : result?.answer ? (
            <div className="rp-answer">
              <Badge>RetailPulse AI</Badge>
              <Markdown>{result.answer}</Markdown>
            </div>
          ) : (
            <div className="rp-empty">
              <Sparkles size={30} />
              <h2>What would you like to discover?</h2>
              <div className="grid sm:grid-cols-2 gap-2">
                {prompts.map((p) => (
                  <Button
                    key={p}
                    variant="outline"
                    className="!whitespace-normal text-left"
                    onClick={() => Q(p)}
                  >
                    {p}
                    <ArrowUpRight size={14} />
                  </Button>
                ))}
              </div>
            </div>
          )}
          <Composer value={q} setValue={Q} busy={busy} onSubmit={ask} label="Ask copilot" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Heading
            icon={BarChart3}
            title="Analysis tools"
            description="Available business capabilities"
          />
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            'Sales performance',
            'Top customers',
            'Inactive customers',
            'Inventory alerts',
            'Customer segments',
            'Top products',
          ].map((x) => (
            <div className="rp-list" key={x}>
              <ShieldCheck size={17} />
              {x}
            </div>
          ))}
          <small>Read-only analysis. Copilot cannot dispatch campaigns.</small>
          {result && (
            <details>
              <summary>Technical response</summary>
              <pre>{JSON.stringify(result, null, 2)}</pre>
            </details>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
export function GrowthWorkspace({ busy, result, onAnalyze, Markdown, Graph }) {
  const [goal, G] = useState(''),
    [days, D] = useState(30);
  const e = result?.evidence || {},
    s = e.get_sales_report || {},
    seg = e.get_customer_segments || {},
    strategy = result?.strategy;
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <Heading
            icon={TrendingUp}
            title="Growth strategy"
            description="Analyze evidence and generate actionable recommendations"
          />
        </CardHeader>
        <CardContent>
          <form
            className="space-y-3"
            onSubmit={(ev) => {
              ev.preventDefault();
              onAnalyze({ goal: goal.trim(), days: Number(days) });
            }}
          >
            <Textarea
              required
              minLength={3}
              maxLength={1000}
              value={goal}
              onChange={(ev) => G(ev.target.value)}
              placeholder="What business outcome do you want to improve?"
            />
            <div className="flex flex-wrap gap-2">
              {[
                'Increase repeat purchases',
                'Convert first-time buyers',
                'Improve customer retention',
              ].map((x) => (
                <Button type="button" variant="outline" key={x} onClick={() => G(x)}>
                  {x}
                </Button>
              ))}
            </div>
            <div className="flex items-end gap-3">
              <label className="max-w-36 text-sm">
                Analysis days
                <Input
                  type="number"
                  min="1"
                  max="365"
                  required
                  value={days}
                  onChange={(ev) => D(ev.target.value)}
                />
              </label>
              <Button disabled={busy || goal.trim().length < 3}>
                <Sparkles size={16} />
                Analyze growth
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
      {busy && (
        <Card>
          <CardHeader>Analyzing sales, customers and inventory…</CardHeader>
        </Card>
      )}
      {strategy ? (
        <>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            {[
              [TrendingUp, 'Revenue', money(s.revenue_minor)],
              [ShoppingCart, 'Orders', s.orders ?? '—'],
              [Users, 'Customers', Object.values(seg).reduce((a, b) => a + b, 0)],
              [Package, 'Low-stock products', e.get_low_stock_products?.length ?? 0],
            ].map(([I, k, v]) => (
              <Card key={k}>
                <CardHeader>
                  <I size={18} />
                  <small>{k}</small>
                  <strong className="text-2xl">{v}</strong>
                </CardHeader>
              </Card>
            ))}
          </div>
          <Card>
            <CardHeader>
              <Heading
                icon={BarChart3}
                title="Strategy report"
                description="Review recommendations before execution"
              />
            </CardHeader>
            <CardContent>
              <TabsRoot defaultValue="strategy">
                <TabsList>
                  <TabsTrigger value="strategy">Strategy</TabsTrigger>
                  <TabsTrigger value="evidence">Evidence</TabsTrigger>
                  <TabsTrigger value="email">Email draft</TabsTrigger>
                </TabsList>
                <TabsContent value="strategy">
                  <Markdown>{strategy.summary}</Markdown>
                  {(strategy.recommendations || []).map((x, i) => (
                    <div className="rp-list" key={i}>
                      <Badge>{i + 1}</Badge>
                      <Markdown>{x}</Markdown>
                    </div>
                  ))}
                </TabsContent>
                <TabsContent value="evidence">
                  <div className="grid lg:grid-cols-2 gap-4">
                    <div>
                      <h3>Customer segments</h3>
                      <Graph
                        donut
                        data={Object.entries(seg).map(([name, value]) => ({ name, value }))}
                      />
                    </div>
                    <div>
                      <h3>Inventory alerts</h3>
                      {(e.get_low_stock_products || []).map((x) => (
                        <div className="rp-list" key={x.sku}>
                          {x.name}
                          <Badge>{x.stock} left</Badge>
                        </div>
                      ))}
                      <h3>Top products</h3>
                      {(e.get_top_products || []).map((x) => (
                        <div className="rp-list" key={x.sku}>
                          {x.name}
                          <Badge>{x.units} sold</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                </TabsContent>
                <TabsContent value="email">
                  <Markdown>{strategy.email_draft}</Markdown>
                </TabsContent>
              </TabsRoot>
              <div className="rp-list">
                <ShieldCheck size={18} />
                AI review: {result.review?.passed ? 'Passed' : 'Needs attention'}. Human review
                required.
              </div>
              {result.review?.issues?.map((x, i) => (
                <p key={i}>{String(x)}</p>
              ))}
              <details>
                <summary>Technical response</summary>
                <pre>{JSON.stringify(result, null, 2)}</pre>
              </details>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardHeader>
            <Heading
              icon={Mail}
              title="Your growth report"
              description="Run an analysis to see real metrics, recommendations and a suggested email."
            />
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
export function ConversationWorkspace({
  conversations,
  selected,
  history,
  busy,
  onCreate,
  onOpen,
  onSend,
  onDelete,
  Markdown,
}) {
  const [title, T] = useState(''),
    [q, Q] = useState('');
  return (
    <div className="rp-chat-grid">
      <Card>
        <CardHeader>
          <Heading
            icon={PanelLeft}
            title="History"
            description={`${conversations.length} conversations`}
          />
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              onCreate(title.trim() || 'Business analysis');
              T('');
            }}
          >
            <Input
              aria-label="Conversation title"
              value={title}
              maxLength={120}
              onChange={(e) => T(e.target.value)}
              placeholder="Conversation title"
            />
            <Button className="w-full" disabled={busy}>
              <Plus size={16} />
              New conversation
            </Button>
          </form>
        </CardHeader>
        <CardContent className="space-y-2 max-h-[60vh] overflow-auto">
          {conversations.map((c) => (
            <Button
              key={c.id}
              variant="ghost"
              disabled={busy}
              className={
                'w-full !justify-start !whitespace-normal ' +
                (selected?.id === c.id ? 'rp-selected' : '')
              }
              onClick={() => {
                Q('');
                onOpen(c);
              }}
            >
              <MessageSquare size={16} />
              {c.title}
            </Button>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center gap-2">
            <Heading
              icon={MessageSquare}
              title={selected?.title || 'Business conversations'}
              description="Persistent conversation memory"
            />
            {selected && (
              <Button
                variant="outline"
                disabled={busy}
                onClick={onDelete}
                aria-label="Delete conversation"
              >
                <Trash2 size={16} />
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {selected ? (
            <>
              <div className="rp-thread" aria-live="polite">
                {!history.length && (
                  <div className="rp-empty">
                    <Sparkles size={26} />
                    <h2>Start a conversation</h2>
                    {prompts.map((p) => (
                      <Button key={p} variant="outline" onClick={() => Q(p)}>
                        {p}
                      </Button>
                    ))}
                  </div>
                )}
                {history.map((r, i) => (
                  <div key={i} className="space-y-2">
                    <div className="rp-user">{r.question}</div>
                    <div className="rp-answer">
                      <Badge>RetailPulse AI</Badge>
                      <Markdown>{r.answer}</Markdown>
                      <details>
                        <summary>AI diagnostics</summary>
                        <pre>{JSON.stringify(r.metrics, null, 2)}</pre>
                      </details>
                    </div>
                  </div>
                ))}
                {busy && <p role="status">Working on your request…</p>}
              </div>
              <Composer
                value={q}
                setValue={Q}
                busy={busy}
                max={2000}
                onSubmit={(x) => {
                  onSend(x);
                  Q('');
                }}
              />
            </>
          ) : (
            <div className="rp-empty">
              <MessageSquare size={32} />
              <h2>Choose or create a conversation</h2>
              <small>Ask follow-up questions and retain business context.</small>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
