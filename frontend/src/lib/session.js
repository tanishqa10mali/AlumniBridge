// Everything the app knows about "who is logged in" and "what can they reach".

export const ROLE = {
  MAIN_ADMIN: 'Main Admin',
  DEPT_ADMIN: 'Department Admin',
  FACULTY: 'Faculty',
  STUDENT: 'Student',
  ALUMNI: 'Alumni',
};

export function getUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function isLoggedIn() {
  return Boolean(getUser() && localStorage.getItem('token'));
}

export function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export const isAdminRole = (role) => role === ROLE.MAIN_ADMIN || role === ROLE.DEPT_ADMIN;

const TITLES = /^(dr|prof|mr|mrs|ms|shri|smt|er)\.?\s+/i;

// "it.admin@example.com" -> "It Admin" (used when a login response has no real name)
function prettyFromEmail(value) {
  return value
    .split('@')[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
}

export function displayName(user) {
  const raw = user?.name || user?.username || '';
  if (!raw) return 'there';
  return raw.includes('@') ? prettyFromEmail(raw) : raw;
}

// "Dr. Meera Kulkarni" -> "Meera"
export function firstName(user) {
  let name = displayName(user);
  while (TITLES.test(name)) name = name.replace(TITLES, '');
  return name.split(' ')[0] || name;
}

export const homePathFor = (role) => (role === ROLE.MAIN_ADMIN ? '/super-admin' : '/dashboard');

/* ---------- Navigation ----------
   One list of screens; each role picks which ones it sees.
   "tabs" = the bottom bar on phones. "menu" = side bar on laptops and the Menu sheet on phones. */
const ITEMS = {
  dashboard:     { to: '/dashboard',            label: 'Home',          icon: 'home',      hint: 'Your overview' },
  feed:          { to: '/feed',                 label: 'Feed',          icon: 'newspaper', hint: 'Achievements and announcements' },
  create:        { to: '/create',               label: 'Post',          icon: 'plus',      hint: 'Share a photo and caption', primary: true },
  search:        { to: '/search',               label: 'Search',        icon: 'search',    hint: 'Find alumni and posts' },
  mentors:       { to: '/mentors',              label: 'Mentors',       icon: 'award',     hint: 'Find a mentor for your interests' },
  updates:       { to: '/updates',              label: 'Updates',       icon: 'star',      hint: 'New alumni and top-rated alumni' },
  events:        { to: '/events',               label: 'Events',        icon: 'calendar',  hint: 'Events, jobs and internships' },
  directory:     { to: '/directory',            label: 'Directory',     icon: 'users',     hint: 'Browse all alumni' },
  messages:      { to: '/messages',             label: 'Messages',      icon: 'message',   hint: 'Your conversations' },
  notifications: { to: '/notifications',        label: 'Notifications', icon: 'bell',      hint: 'Alerts for you and your batch' },
  profile:       { to: '/profile',              label: 'Profile',       icon: 'user',      hint: 'Your details and completion' },
  settings:      { to: '/settings',             label: 'Settings',      icon: 'sliders',   hint: 'Interests and notification choices' },
  adminHub:      { to: '/admin',                label: 'Manage',        icon: 'grid',      hint: 'All admin tools', end: true },
  requests:      { to: '/admin/requests',       label: 'Requests',      icon: 'clipboard', hint: 'Review alumni registrations' },
  users:         { to: '/admin/users',          label: 'Manage users',  icon: 'upload',    hint: 'Add students and faculty' },
  news:          { to: '/admin/news',           label: 'News approval', icon: 'newspaper', hint: 'Approve college news for the feed' },
  bulk:          { to: '/admin/bulk-message',   label: 'Bulk message',  icon: 'mail',      hint: 'Message alumni by specialization' },
  superAdmin:    { to: '/super-admin',          label: 'Home',          icon: 'shield',    hint: 'Department admins' },
};

const CONFIG = {
  member: {
    tabs: ['dashboard', 'feed', 'create', 'messages', 'profile'],
    menu: ['dashboard', 'feed', 'search', 'mentors', 'updates', 'events', 'directory', 'messages', 'notifications', 'profile', 'settings'],
  },
  deptAdmin: {
    tabs: ['dashboard', 'requests', 'create', 'messages', 'adminHub'],
    menu: ['dashboard', 'requests', 'users', 'news', 'bulk', 'feed', 'events', 'search', 'messages', 'notifications', 'profile', 'settings'],
  },
  mainAdmin: {
    tabs: ['superAdmin', 'feed', 'messages', 'profile'],
    menu: ['superAdmin', 'feed', 'search', 'messages', 'notifications', 'profile', 'settings'],
  },
};

export function navFor(role) {
  const cfg =
    role === ROLE.MAIN_ADMIN ? CONFIG.mainAdmin :
    role === ROLE.DEPT_ADMIN ? CONFIG.deptAdmin :
    CONFIG.member;
  const build = (keys) => keys.map((key) => ({ key, ...ITEMS[key] }));
  return { tabs: build(cfg.tabs), menu: build(cfg.menu) };
}

export const canPost = (role) => role !== ROLE.MAIN_ADMIN;
