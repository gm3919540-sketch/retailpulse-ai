import React from 'react';
import { field } from '../components/WorkspaceCommon';

export default function KnowledgePage({ form, act, table, btn, admin, question, askConfirm }) {
  return (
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
        {form([question], (d) => act('/knowledge/ask', 'POST', d, false), 'Ask knowledge base')}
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
  );
}
