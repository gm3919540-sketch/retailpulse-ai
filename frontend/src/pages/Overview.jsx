import React from 'react';
import { Graph, money } from '../components/WorkspaceCommon';
import { motion } from 'framer-motion';

export default function OverviewPage({ rows }) {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          ['Lifetime revenue', money(rows('segments').reduce((a, x) => a + x.monetary_minor, 0))],
          ['Customers (listed)', rows('customers').length],
          ['Orders (listed)', rows('orders').length],
          ['Products (listed)', rows('products').length],
        ].map(([k, v]) => (
          <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} key={k}>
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
            rows('segments').reduce((a, x) => ({ ...a, [x.segment]: (a[x.segment] || 0) + 1 }), {}),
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
  );
}
