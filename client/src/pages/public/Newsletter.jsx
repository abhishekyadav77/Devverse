import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../../services/api.js';
export default function Newsletter() {
  const [action, token, id] = useLocation().hash.slice(1).split('/');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true);
    try {
      const { data } = await api.post('/newsletter/' + action, { id, token });
      setMessage(data.data.message);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="container-page py-20 text-center">
      <h1 className="mb-6 text-3xl font-bold">DevVerse newsletter</h1>
      {message ? (
        <p role="status">{message}</p>
      ) : ['confirm', 'unsubscribe'].includes(action) && token ? (
        <button disabled={busy} className="btn-primary" onClick={submit}>
          {action === 'confirm' ? 'Confirm subscription' : 'Unsubscribe'}
        </button>
      ) : (
        <p>Open the link from your newsletter email.</p>
      )}
    </section>
  );
}
