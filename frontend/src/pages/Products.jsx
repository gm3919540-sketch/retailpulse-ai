import React from 'react';
import { field } from '../components/WorkspaceCommon';
import { BulkImport } from '../BulkImport';

export default function ProductsPage({ form, act, busy, table, btn }) {
  return (
    <>
      <BulkImport
        kind="products"
        busy={busy}
        onImport={(csv_text) => act('/products/import', 'POST', { csv_text })}
      />
      <section>
        {form(
          [field('name'), field('sku'), field('price_rupees', 'number'), field('stock', 'number')],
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
  );
}
