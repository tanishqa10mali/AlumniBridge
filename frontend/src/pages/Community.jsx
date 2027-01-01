import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api from '../api';
import { Button, Card, Chip, EmptyState, Input, PageContainer, PageHeader, Textarea, useToast } from '../components/ui';

export function useData(url) {
  const [data, setData] = useState(null);
  const load = useCallback(() => api.get(url).then((r) => setData(r.data)).catch(() => setData([])), [url]);
  useEffect(() => { load(); }, [load]);
  return [data, load];
}

function Photo({ id }) {
  const [src, setSrc] = useState('');
  useEffect(() => { api.get(`/posts/${id}/photo`).then((r) => setSrc(r.data.photo)).catch(() => {}); }, [id]);
  return src ? <img src={src} alt="" className="mb-2 w-full rounded-lg" /> : <p className="mb-2 text-sm text-muted">Loading photo…</p>;
}

export function PostCard({ p, reload, open, onRemoved }) {
  const [text, setText] = useState('');
  const toast = useToast();
  const act = (path, body) => api.post(`/posts/${p.id}/${path}`, body).then(reload);
  const share = async () => {
    try { await navigator.clipboard.writeText(`${location.origin}/post/${p.id}`); toast('Link copied', 'success'); }
    catch { toast('Could not copy the link', 'error'); }
  };
  const remove = () => {
    if (window.confirm('Delete this post?')) api.delete(`/posts/${p.id}`).then(() => { onRemoved?.(p.id); reload(); }).catch(() => toast('Could not delete the post', 'error'));
  };
  return (
    <Card className="mb-3">
      <p className="font-semibold text-brand-dark">{p.author}</p>
      {p.achievement?.title && <p className="text-sm text-muted">{p.achievement.title}, {p.achievement.category}, {p.achievement.level} {p.achievement.date}</p>}
      <p className="my-2 whitespace-pre-line break-words">{p.text}</p>
      {p.hasPhoto && <Photo id={p.id} />}
      <div className="flex flex-wrap gap-2">
        <Chip selected={p.liked} onClick={() => act('like')}>Like {p.likes}</Chip>
        <Link to={`/post/${p.id}`} className="self-center px-2 text-sm">Comments {p.comments.length}</Link>
        <Chip onClick={() => act('repost')}>Repost {p.reposts}</Chip>
        <Chip onClick={share}>Share</Chip>
        {p.removable && <Chip onClick={remove}>Delete</Chip>}
        {p.email && <Link to="/messages" state={{ contactEmail: p.email, contactName: p.author }} className="self-center px-2 text-sm">Message</Link>}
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
  const published = useLocation().state?.published;
  const nav = useNavigate();
  const [undo, setUndo] = useState(published ? { id: published, label: 'Post published.' } : null);
  const revert = async () => {
    if (undo.deleted) await api.post(`/posts/${undo.id}/restore`);
    else await api.delete(`/posts/${undo.id}`);
    setUndo(null);
    nav('.', { replace: true, state: null });
    reload();
  };
  const shown = (posts || []).filter((p) => (!id || p.id === id) && (!params.get('author') || p.author === params.get('author')));
  return (
    <PageContainer>
      <PageHeader title={id ? 'Post' : 'Feed'} />
      {undo && <Card className="mb-3 flex items-center justify-between"><span>{undo.label}</span><Button size="sm" variant="outline" onClick={revert}>Undo</Button></Card>}
      {!posts && <p className="text-muted">Loading posts…</p>}
      {posts && !shown.length && <EmptyState title="No posts yet" />}
      {shown.map((p) => <PostCard key={p.id} p={p} reload={reload} open={Boolean(id)} onRemoved={(postId) => setUndo({ id: postId, deleted: true, label: 'Post deleted.' })} />)}
    </PageContainer>
  );
}

export function CreatePost() {
  const [photo, setPhoto] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState('');
  const [last, setLast] = useState('');
  const [note, setNote] = useState('');
  const nav = useNavigate();
  const toast = useToast();
  const fail = (err) => toast(err.response?.data?.reasons?.[0] || err.response?.data?.error || 'Something went wrong. Check that the server is running.', 'error');

  const pick = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const img = await createImageBitmap(file);
      const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      setPhoto(canvas.toDataURL('image/jpeg', 0.8));
      setNote('');
    } catch { toast('Could not read that photo', 'error'); }
  };

  const generate = async () => {
    setBusy('caption');
    try {
      const { data } = await api.post('/ai/post-assistant/draft', { caption_only: true, image_base64: photo, notes: text === last ? '' : text });
      setText(data.data.draft.description);
      setLast(data.data.draft.description);
      setNote(data.reasons.join(' '));
    } catch (err) { fail(err); }
    setBusy('');
  };

  const publish = async () => {
    setBusy('post');
    try {
      const res = await api.post('/posts', { text, photo });
      toast('Posted', 'success');
      nav('/feed', { state: { published: res.data.id } });
    } catch (err) { fail(err); setBusy(''); }
  };

  return (
    <PageContainer className="space-y-3">
      <PageHeader title="Create post" />
      <Input label="Photo" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={pick} />
      {photo && <img src={photo} alt="Preview" className="max-h-64 rounded-lg" />}
      {photo && <Button variant="outline" loading={busy === 'caption'} disabled={Boolean(busy)} onClick={generate}>Generate caption</Button>}
      <Textarea label="Caption" value={text} onChange={(e) => setText(e.target.value)} />
      {note && <p className="text-sm text-muted">{note}</p>}
      <Button full loading={busy === 'post'} disabled={Boolean(busy) || (!text.trim() && !photo)} onClick={publish}>Publish</Button>
    </PageContainer>
  );
}
