import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import api from '../api';
import { Button, ButtonLink, Card, Chip, EmptyState, Input, PageContainer, PageHeader } from '../components/ui';
import { useData } from './Community';

const Person = ({ p, children }) => (
  <Card className="mb-3">
    <p className="font-semibold text-brand-dark">{p.name}</p>
    <p className="text-sm text-muted">{[p.jobRole, p.company, p.department, p.batch && `Batch ${p.batch}`, p.location].filter(Boolean).join(' | ')}</p>
    {p.similarity != null && <p className="mt-1 text-xs text-muted">Match score: {Math.round(p.similarity * 100)}%</p>}
    {children}
  </Card>
);

export function Search() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const [tab, setTab] = useState('People');
  const [results, setResults] = useState({ alumni: [], posts: [] });
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!q.trim()) {
      setResults({ alumni: [], posts: [] });
      setSuggestions([]);
      setError('');
      return undefined;
    }
    let active = true;
    const timer = setTimeout(() => {
      api.get('/search/suggestions', { params: { q } })
        .then(({ data }) => { if (active) setSuggestions(data.suggestions || []); })
        .catch(() => { if (active) setSuggestions([]); });
      setLoading(true);
      setError('');
      api.get('/search', { params: { q } })
        .then(({ data }) => { if (active) setResults({ alumni: data.alumni || [], posts: data.posts || [] }); })
        .catch(() => { if (active) setError('Search could not connect. Check that the backend is running and try again.'); })
        .finally(() => { if (active) setLoading(false); });
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [q]);

  const found = tab === 'People' ? results.alumni : results.posts;
  return (
    <PageContainer>
      <PageHeader title="Search" />
      <Input aria-label="Search" placeholder="Name, skill, department, batch or city" value={q} onChange={(e) => setParams({ q: e.target.value }, { replace: true })} />
      {suggestions.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-2" aria-label="Search suggestions">
          {suggestions.map((suggestion, index) => (
            <Chip key={`${suggestion}-${index}`} onClick={() => setParams({ q: suggestion }, { replace: true })}>{suggestion}</Chip>
          ))}
        </div>
      )}
      <div className="my-3 flex gap-2">{['People', 'Posts'].map((t) => <Chip key={t} selected={t === tab} onClick={() => setTab(t)}>{t}</Chip>)}</div>
      {loading && <p className="py-4 text-sm text-muted">Searching...</p>}
      {error && <p role="alert" className="py-4 text-sm text-danger">{error}</p>}
      {!loading && !error && q.trim() && !found.length && <EmptyState title="No matches">Try a different word.</EmptyState>}
      {tab === 'People' && found.map((person) => <Person key={person.id} p={person} />)}
      {tab === 'Posts' && found.map((post) => (
        <Card key={post.id} className="mb-3">
          <p className="font-semibold text-brand-dark">{post.caption}</p>
          {post.description && <p className="my-2 whitespace-pre-line text-sm">{post.description}</p>}
          <p className="text-sm text-muted">{[post.eventType, post.eventDate, post.location].filter(Boolean).join(' | ')}</p>
          {post.similarity != null && <p className="mt-1 text-xs text-muted">Match score: {Math.round(post.similarity * 100)}%</p>}
        </Card>
      ))}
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
