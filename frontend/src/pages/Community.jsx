import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api from '../api';
import { ROLE, getUser } from '../lib/session';
import { Button, Card, Chip, EmptyState, Input, PageContainer, PageHeader, Textarea, useToast } from '../components/ui';

export function useData(url) {
  const [data, setData] = useState(null);
  const load = useCallback(() => api.get(url).then((r) => setData(r.data)).catch(() => setData([])), [url]);
  useEffect(() => { load(); }, [load]);
  return [data, load];
}

export function PostCard({ p, reload, open }) {
  const [text, setText] = useState('');
  const toast = useToast();
  const user = getUser();
  const act = (path, body) => api.post(`/posts/${p.id}/${path}`, body).then(reload);
  const share = async () => {
    try { await navigator.clipboard.writeText(`${location.origin}/post/${p.id}`); toast('Link copied', 'success'); }
    catch { toast('Could not copy the link', 'error'); }
  };
  const canRemove = user?.role === ROLE.DEPT_ADMIN && (!user.department || user.department === p.department);
  return (
    <Card className="mb-3">
      <p className="font-semibold text-brand-dark">{p.author}</p>
      {p.achievement?.title && <p className="text-sm text-muted">{p.achievement.title}, {p.achievement.category}, {p.achievement.level} {p.achievement.date}</p>}
      <p className="my-2 whitespace-pre-line break-words">{p.text}</p>
      {p.photo && <img src={p.photo} alt="" className="mb-2 w-full rounded-lg" />}
      <div className="flex flex-wrap gap-2">
        <Chip selected={p.liked} onClick={() => act('like')}>Like {p.likes}</Chip>
        <Link to={`/post/${p.id}`} className="self-center px-2 text-sm">Comments {p.comments.length}</Link>
        <Chip onClick={() => act('repost')}>Repost {p.reposts}</Chip>
        <Chip onClick={share}>Share</Chip>
        {canRemove && <Chip onClick={() => api.delete(`/posts/${p.id}`).then(reload)}>Remove</Chip>}
      </div>
      {open && (
        <div className="mt-3 space-y-2">
          {p.comments.map((c, i) => <p key={i}><b>{c.author}</b> {c.text}</p>)}
          <Input aria-label="Comment" placeholder="Write a comment" value={text} onChange={(e) => setText(e.target.value)} />
          <Button size="sm" disabled={!text.trim()} onClick={() => { act('comments', { text }); setText(''); }}>Comment</Button>
        </div>
      )}
    </Card>
  );
}

export function Feed() {
  const [posts, reload] = useData('/posts');
  const { id } = useParams();
  const [params] = useSearchParams();
  const shown = (posts || []).filter((p) => (!id || p.id === id) && (!params.get('author') || p.author === params.get('author')));
  return (
    <PageContainer>
      <PageHeader title={id ? 'Post' : 'Feed'} />
      {posts && !shown.length && <EmptyState title="No posts yet" />}
      {shown.map((p) => <PostCard key={p.id} p={p} reload={reload} open={Boolean(id)} />)}
    </PageContainer>
  );
}

export function CreatePost() {
  const [f, setF] = useState({ text: '', photo: '', category: '', title: '', date: '', level: '' });
  const nav = useNavigate();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const pick = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setF((old) => ({ ...old, photo: reader.result }));
    reader.readAsDataURL(file);
  };
  const submit = () => {
    const { text, photo, ...achievement } = f;
    api.post('/posts', { text, photo, achievement }).then(() => nav('/feed'));
  };
  return (
    <PageContainer className="space-y-3">
      <PageHeader title="Create post" />
      <Textarea label="Caption" value={f.text} onChange={set('text')} />
      <Input label="Photo" type="file" accept="image/*" onChange={pick} />
      {f.photo && <img src={f.photo} alt="Preview" className="max-h-64 rounded-lg" />}
      {['title', 'category', 'level'].map((k) => <Input key={k} label={`Achievement ${k} (optional)`} value={f[k]} onChange={set(k)} />)}
      <Input label="Achievement date (optional)" type="date" value={f.date} onChange={set('date')} />
      <Button full disabled={!f.text.trim() && !f.photo} onClick={submit}>Publish</Button>
    </PageContainer>
  );
}
