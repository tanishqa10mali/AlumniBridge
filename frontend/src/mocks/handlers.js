// Demo backend. Delete an entry when the real route is ready.
const KEY = 'ab-demo';
const P = (id, name, headline, department, batch, location, skills, rating) => ({ id, name, headline, department, batch, location, skills: skills.split(','), rating });
const seed = () => ({
  people: [
    P('1', 'Priya Shah', 'Machine learning engineer', 'CSE', '2019', 'Pune', 'Python,Machine Learning,AI', 5),
    P('2', 'Rohan Patil', 'Full stack developer', 'IT', '2021', 'Mumbai', 'React,Node,MongoDB', 4),
    P('3', 'Sneha Kulkarni', 'Design engineer', 'Mechanical', '2018', 'Bengaluru', 'CAD,Manufacturing', 4),
    P('4', 'Amit Jadhav', 'Cloud architect', 'CSE', '2016', 'Hyderabad', 'AWS,DevOps,Python', 5),
  ],
  posts: [{ id: 'p1', author: 'Priya Shah', department: 'CSE', text: 'Excited to share that our team won the national AI hackathon.', likes: 12, liked: false, reposts: 1, comments: [], achievement: { category: 'Competition', title: 'National AI hackathon winner', date: '2026-12-10', level: 'National' } }],
  notes: ['Rohan Patil commented on a post', 'Alumni meet registrations are open', 'Sneha Kulkarni has a birthday this week'].map((text, i) => ({ id: String(i), text, read: false })),
  news: [{ id: 'n1', title: 'College announces new research lab', source: 'https://example.com/news', status: 'pending' }],
  settings: { interests: 'React, AI', phone: '', location: '', likes: true, batch: true, birthdays: true, bulk: true },
  mentorRequests: [],
});
let db;
try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
db = db || seed();
const save = (result) => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage full */ } return result ?? { ok: true }; };
const h = (method, path, handler) => ({ method, path, handler });
const post = (id) => db.posts.find((p) => p.id === id);

export const handlers = [
  h('GET', '/posts', () => db.posts),
  h('POST', '/posts', ({ body, user }) => { db.posts.unshift({ ...body, id: `p${Date.now()}`, author: user?.name || user?.username || 'You', department: user?.department, likes: 0, liked: false, reposts: 0, comments: [] }); return save(); }),
  h('POST', '/posts/:id/like', ({ params }) => { const p = post(params.id); p.liked = !p.liked; p.likes += p.liked ? 1 : -1; return save(p); }),
  h('POST', '/posts/:id/repost', ({ params }) => { const p = post(params.id); p.reposts += 1; return save(p); }),
  h('POST', '/posts/:id/comments', ({ params, body, user }) => { const p = post(params.id); p.comments.push({ author: user?.name || user?.username || 'You', text: body.text }); return save(p); }),
  h('DELETE', '/posts/:id', ({ params }) => { db.posts = db.posts.filter((p) => p.id !== params.id); return save(); }),
  h('GET', '/people', () => db.people),
  h('GET', '/mentor-requests', () => db.mentorRequests),
  h('POST', '/mentor-requests', ({ body }) => { db.mentorRequests.push(body.id); return save(); }),
  h('GET', '/notifications', () => db.notes),
  h('GET', '/notifications/unread-count', () => ({ count: db.notes.filter((n) => !n.read).length })),
  h('POST', '/notifications/read', () => { db.notes.forEach((n) => { n.read = true; }); return save(); }),
  h('GET', '/settings', () => db.settings),
  h('PUT', '/settings', ({ body }) => { db.settings = body; return save(); }),
  h('GET', '/news', () => db.news.filter((n) => n.status === 'pending')),
  h('POST', '/news/:id', ({ params, body }) => { const n = db.news.find((x) => x.id === params.id); n.status = body.status; if (body.status === 'approved') db.posts.unshift({ id: n.id, author: 'College news', text: `${n.title}\n${n.source}`, likes: 0, reposts: 0, comments: [] }); return save(); }),
  h('POST', '/bulk-message', () => ({ ok: true })),
];
