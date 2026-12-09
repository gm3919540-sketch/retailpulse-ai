import React from 'react';
import { Table, CsvImport, field } from '../components/WorkspaceCommon';

export default function CustomersPage({ rows, form, act, busy }) {
  return (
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
              segment: rows('segments').find((x) => x.customer_id === c.id)?.segment || 'Unknown',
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
  );
}
