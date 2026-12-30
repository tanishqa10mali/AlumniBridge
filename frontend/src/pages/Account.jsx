import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { getUser, navFor } from '../lib/session';
import { Button, Card, Chip, EmptyState, Input, PageContainer, PageHeader, Textarea, useToast } from '../components/ui';
import { useData } from './Community';

export function Notifications() {
  const [notes, reload] = useData('/notifications');
  return (
    <PageContainer>
      <PageHeader title="Notifications" actions={<Button size="sm" onClick={() => api.post('/notifications/read').then(reload)}>Mark all read</Button>} />
      {(notes || []).map((n) => <Card key={n.id} className={`mb-2 ${n.read ? 'text-muted' : 'font-semibold'}`}>{n.text}</Card>)}
    </PageContainer>
  );
}

export function Settings() {
  const [saved] = useData('/settings');
  const [f, setF] = useState(null);
  const toast = useToast();
  useEffect(() => { setF(saved); }, [saved]);
  if (!f) return null;
  return (
    <PageContainer className="space-y-3">
      <PageHeader title="Settings" />
      {['interests', 'phone', 'location'].map((k) => <Input key={k} label={k[0].toUpperCase() + k.slice(1)} value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} />)}
      {[['likes', 'Replies and likes'], ['batch', 'Batch notices'], ['birthdays', 'Birthday reminders'], ['bulk', 'Bulk messages']].map(([k, label]) => (
        <label key={k} className="flex gap-2"><input type="checkbox" checked={Boolean(f[k])} onChange={(e) => setF({ ...f, [k]: e.target.checked })} />{label}</label>
      ))}
      <Button onClick={() => api.put('/settings', f).then(() => toast('Settings saved', 'success'))}>Save settings</Button>
    </PageContainer>
  );
}

export function AdminHub() {
  return (
    <PageContainer>
      <PageHeader title="Manage" />
      {navFor(getUser().role).menu.filter((m) => ['requests', 'users', 'news', 'bulk'].includes(m.key)).map((m) => (
        <Link key={m.key} to={m.to}><Card className="mb-3"><b>{m.label}</b><p className="text-sm text-muted">{m.hint}</p></Card></Link>
      ))}
    </PageContainer>
  );
}

export function News() {
  const [items, reload] = useData('/news');
  const decide = (id, status) => api.post(`/news/${id}`, { status }).then(reload);
  return (
    <PageContainer>
      <PageHeader title="News approval" />
      {items && !items.length && <EmptyState title="Nothing waiting for approval" />}
      {(items || []).map((n) => (
        <Card key={n.id} className="mb-3 space-y-2">
          <b>{n.title}</b>
          <a href={n.source} target="_blank" rel="noreferrer" className="block text-sm underline">Source</a>
          <div className="flex gap-2"><Button size="sm" onClick={() => decide(n.id, 'approved')}>Approve</Button><Chip onClick={() => decide(n.id, 'rejected')}>Reject</Chip></div>
        </Card>
      ))}
    </PageContainer>
  );
}

export function BulkMessage() {
  const [people] = useData('/people');
  const [aud, setAud] = useState('');
  const [text, setText] = useState('');
  const [confirm, setConfirm] = useState(false);
  const toast = useToast();
  const count = (people || []).filter((p) => `${p.department} ${p.batch} ${p.skills}`.toLowerCase().includes(aud.toLowerCase())).length;
  const send = () => {
    if (!confirm) return setConfirm(true);
    return api.post('/bulk-message', { audience: aud, text }).then(() => { toast(`Demo: message to ${count} alumni recorded`, 'success'); setText(''); setConfirm(false); });
  };
  return (
    <PageContainer className="space-y-3">
      <PageHeader title="Bulk message" />
      <Input label="Specialization or batch (blank means all)" value={aud} onChange={(e) => { setAud(e.target.value); setConfirm(false); }} />
      <Textarea label="Message" value={text} onChange={(e) => setText(e.target.value)} />
      <p>Reaches {count} alumni</p>
      <Button disabled={!text.trim() || !count} onClick={send}>{confirm ? 'Confirm and send' : 'Send'}</Button>
    </PageContainer>
  );
}
