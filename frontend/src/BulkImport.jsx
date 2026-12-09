import { useState } from 'react';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
const templates = {
  products: 'sku,name,price_minor,stock\nWH-001,Headphones,199900,100\n',
  orders:
    'order_ref,customer_email,product_sku,quantity,unit_price_minor,purchased_on\nORD-001,customer@example.com,WH-001,1,199900,2026-01-01\n',
};
export function BulkImport({ kind, busy, onImport }) {
  const [csv, S] = useState(''),
    [error, E] = useState('');
  return (
    <Card className="my-4">
      <CardHeader>
        <CardTitle>Import {kind} CSV</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p>
          {kind === 'orders'
            ? 'Historical orders preserve current stock. Import customers and products first.'
            : 'Prices are in paise. Duplicate SKUs reject the entire import.'}
        </p>
        <Button asChild variant="outline">
          <a
            download={`${kind}-template.csv`}
            href={'data:text/csv;charset=utf-8,' + encodeURIComponent(templates[kind])}
          >
            Download template
          </a>
        </Button>
        <Input
          type="file"
          accept=".csv,text/csv"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            if (f.size > 2000000) {
              E('Maximum file size 2 MB');
              return;
            }
            E('');
            S(await f.text());
          }}
        />
        <Textarea
          aria-label="CSV content"
          value={csv}
          onChange={(e) => S(e.target.value)}
          placeholder={templates[kind]}
        />
        {error && <p role="alert">{error}</p>}
        {csv && <pre className="overflow-auto">{csv.split(/\r?\n/).slice(0, 6).join('\n')}</pre>}
        <Button disabled={busy || !csv.trim()} onClick={() => onImport(csv)}>
          Import {kind}
        </Button>
      </CardContent>
    </Card>
  );
}
