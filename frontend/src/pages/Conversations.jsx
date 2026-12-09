import React from 'react';
import { Markdown } from '../components/WorkspaceCommon';
import { ConversationWorkspace } from '../AIWorkspace';

export default function ConversationsPage({
  rows,
  busy,
  question,
  selected,
  result,
  run,
  api,
  setSelected,
  setResult,
  load,
  askConfirm,
}) {
  return (
    <ConversationWorkspace
      Markdown={Markdown}
      conversations={rows('conversations')}
      selected={selected}
      history={Array.isArray(result) ? result : []}
      busy={busy}
      onCreate={(title) =>
        run(async () => {
          const c = await api('/conversations', 'POST', { title });
          setSelected(c);
          setResult([]);
          await load();
        })
      }
      onOpen={(r) =>
        run(async () => {
          const h = await api('/conversations/' + r.id + '/messages');
          setSelected(r);
          setResult(h);
        })
      }
      onSend={(question) =>
        run(async () => {
          await api('/conversations/' + selected.id + '/messages', 'POST', { question });
          setResult(await api('/conversations/' + selected.id + '/messages'));
        })
      }
      onDelete={async () => {
        if (await askConfirm('Permanently delete this conversation?'))
          run(async () => {
            await api('/conversations/' + selected.id, 'DELETE');
            setSelected(null);
            setResult(null);
            await load();
          });
      }}
    />
  );
}
