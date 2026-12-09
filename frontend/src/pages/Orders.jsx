import React from 'react';
import { Table, field } from '../components/WorkspaceCommon';
import { BulkImport } from '../BulkImport';

export default function OrdersPage({ rows, form, act, busy, opts }) {
  return (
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
                rows('customers').find((c) => c.id === x.customer_id)?.name || x.customer_id,
            }))}
            cols={['id', 'customer', 'purchased_on']}
          />
        }
      </section>
    </>
  );
}
