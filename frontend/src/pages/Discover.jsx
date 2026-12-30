import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import api from '../api';
import { Button, ButtonLink, Card, Chip, EmptyState, Input, PageContainer, PageHeader, Stars } from '../components/ui';
import { PostCard, useData } from './Community';

const has = (obj, q) => JSON.stringify(obj).toLowerCase().includes(q.trim().toLowerCase());
const Person = ({ p, children }) => (
  <Card className="mb-3">
    <Link to={`/people/${p.id}`} className="font-semibold text-brand-dark">{p.name}</Link>
    <p className="text-sm text-muted">{p.headline}, {p.department} {p.batch}, {p.location}</p>
    <Stars value={p.rating} />
    {children}
  </Card>
);

export function Search() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const [tab, setTab] = useState('People');
  const [people] = useData('/people');
  const [posts, reload] = useData('/posts');
  const found = ((tab === 'People' ? people : posts) || []).filter((x) => has(x, q));
  return (
    <PageContainer>
      <PageHeader title="Search" />
      <Input aria-label="Search" placeholder="Name, skill, department, batch or city" value={q} onChange={(e) => setParams({ q: e.target.value }, { replace: true })} />
      <div className="my-3 flex gap-2">{['People', 'Posts'].map((t) => <Chip key={t} selected={t === tab} onClick={() => setTab(t)}>{t}</Chip>)}</div>
      {!found.length && <EmptyState title="No matches">Try a different word.</EmptyState>}
      {found.map((x) => (tab === 'People' ? <Person key={x.id} p={x} /> : <PostCard key={x.id} p={x} reload={reload} />))}
    </PageContainer>
  );
}

export function Mentors() {
  const [people] = useData('/people');
  const [asked, reload] = useData('/mentor-requests');
  const [picked, setPicked] = useState([]);
  const all = [...new Set((people || []).flatMap((p) => p.skills))];
  const matches = (people || []).map((p) => ({ p, why: p.skills.filter((s) => picked.includes(s)) }))
    .filter((m) => m.why.length).sort((a, b) => b.why.length - a.why.length).slice(0, 5);
  return (
    <PageContainer>
      <PageHeader title="Mentors" subtitle="Choose your interests" />
      <div className="mb-4 flex flex-wrap gap-2">{all.map((s) => <Chip key={s} selected={picked.includes(s)} onClick={() => setPicked(picked.includes(s) ? picked.filter((x) => x !== s) : [...picked, s])}>{s}</Chip>)}</div>
      {matches.map(({ p, why }) => (
        <Person key={p.id} p={p}>
          <p className="my-2 text-sm">{Math.round((why.length / picked.length) * 100)}% match: {why.join(', ')}</p>
          <Button size="sm" disabled={asked?.includes(p.id)} onClick={() => api.post('/mentor-requests', { id: p.id }).then(reload)}>{asked?.includes(p.id) ? 'Requested' : 'Request mentoring'}</Button>
        </Person>
      ))}
    </PageContainer>
  );
}

export function PersonProfile() {
  const { key } = useParams();
  const [people] = useData('/people');
  const p = people?.find((x) => x.id === key || x.name === key);
  if (!people) return null;
  if (!p) return <EmptyState title="Profile not found" />;
  return (
    <PageContainer>
      <Person p={p}><p className="my-2">{p.skills.join(', ')}</p><ButtonLink to="/messages" size="sm">Open messages</ButtonLink></Person>
      <Link to={`/feed?author=${encodeURIComponent(p.name)}`}>See posts by {p.name}</Link>
    </PageContainer>
  );
}

export function Updates() {
  const [people] = useData('/people');
  return (
    <PageContainer>
      <PageHeader title="Updates" subtitle="Top-rated alumni" />
      {[...(people || [])].sort((a, b) => b.rating - a.rating).map((p) => <Person key={p.id} p={p} />)}
    </PageContainer>
  );
}
