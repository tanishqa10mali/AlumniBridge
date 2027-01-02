import { useEffect, useState } from 'react';
import api from '../api';
import { getUser } from '../lib/session';
import { Button, Card, Input, useToast } from './ui';

export default function BirthdayCard() {
  const [f, setF] = useState(null);
  const toast = useToast();
  const alumni = getUser()?.role === 'Alumni';
  useEffect(() => { if (alumni) api.get('/birthday').then((r) => setF(r.data)).catch(() => {}); }, [alumni]);
  if (!f) return null;
  const save = () => api.put('/birthday', f).then(() => toast('Birthday saved', 'success')).catch(() => toast('Could not save', 'error'));
  return (
    <Card className="mx-auto my-4 max-w-2xl space-y-2">
      <Input label="Date of birth (only you can see this)" type="date" value={f.dob} onChange={(e) => setF({ ...f, dob: e.target.value })} />
      <label className="flex gap-2"><input type="checkbox" checked={f.show_post} onChange={(e) => setF({ ...f, show_post: e.target.checked })} />Post a birthday greeting in the feed (others will know the day)</label>
      <Button size="sm" disabled={!f.dob} onClick={save}>Save birthday</Button>
    </Card>
  );
}
