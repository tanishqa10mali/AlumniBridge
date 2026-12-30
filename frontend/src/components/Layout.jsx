import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import api, { MOCKS_ENABLED } from '../api';
import { ROLE, displayName, getUser, logout, navFor } from '../lib/session';
import { Icon } from './Icons';
import Logo from './Logo';
import BottomNav from './BottomNav';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import { Avatar, BottomSheet, Button, ButtonLink, ToastProvider } from './ui';

// Counts for the little red badges. A missing backend route simply counts as zero.
function useBadges(user, pathname) {
  const [badges, setBadges] = useState({ messages: 0, notifications: 0, requests: 0 });
  const role = user?.role;

  useEffect(() => {
    if (!role) return undefined;
    let alive = true;
    const set = (patch) => alive && setBadges((b) => ({ ...b, ...patch }));

    api.get('/messages/inbox')
      .then((r) => set({ messages: (r.data?.data || []).reduce((n, c) => n + (c.unread_count || 0), 0) }))
      .catch(() => {});
    api.get('/notifications/unread-count')
      .then((r) => set({ notifications: r.data?.count || 0 }))
      .catch(() => {});
    if (role === ROLE.DEPT_ADMIN) {
      api.get('/admin/pending-alumni')
        .then((r) => set({ requests: Array.isArray(r.data) ? r.data.length : 0 }))
        .catch(() => {});
    }
    return () => { alive = false; };
  }, [role, pathname]);

  return badges;
}

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(() => getUser());
  const [accountOpen, setAccountOpen] = useState(false);
  const badges = useBadges(user, location.pathname);

  useEffect(() => { setUser(getUser()); }, [location.pathname]);
  useEffect(() => {
    const sync = () => setUser(getUser());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const handleLogout = () => {
    logout();
    setUser(null);
    setAccountOpen(false);
    navigate('/login', { replace: true });
  };

  /* ---------- Not logged in: slim header only ---------- */
  if (!user) {
    return (
      <div className="min-h-dvh bg-surface">
        <header className="bg-brand pt-safe text-white">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
            <Link to="/" aria-label="AlumniBridge home"><Logo /></Link>
            <ButtonLink to="/login" variant="accent" size="sm">Log in</ButtonLink>
          </div>
        </header>
        <Outlet />
      </div>
    );
  }

  /* ---------- Logged in: full app shell ---------- */
  const { tabs, menu } = navFor(user.role);
  const tabKeys = new Set(tabs.map((t) => t.key));
  // Everything not on the bottom bar is reachable from the account sheet
  const sheetItems = menu.filter((m) => (!tabKeys.has(m.key) || m.key === 'profile') && m.key !== 'dashboard' && m.key !== 'superAdmin');

  return (
    <ToastProvider>
      <div className="min-h-dvh bg-surface">
        <Sidebar user={user} menu={menu} badges={badges} onLogout={handleLogout} />

        <div className="lg:pl-64">
          <TopBar user={user} badges={badges} onOpenAccount={() => setAccountOpen(true)} />
          <main className="pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-8">
            {MOCKS_ENABLED && (
              <div className="bg-gold px-3 py-1 text-center text-xs font-semibold text-brand-dark">
                Demo data is on: some screens show sample information
              </div>
            )}
            <Outlet />
          </main>
        </div>

        <BottomNav tabs={tabs} badges={badges} />

        <BottomSheet open={accountOpen} onClose={() => setAccountOpen(false)} title="Menu">
          <div className="flex items-center gap-3">
            <Avatar name={displayName(user)} size="lg" />
            <div className="min-w-0">
              <p className="truncate font-semibold text-brand-dark">{displayName(user)}</p>
              <p className="text-sm text-muted">{user.role}</p>
            </div>
          </div>
          <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line">
            {sheetItems.map((item) => (
              <li key={item.key}>
                <Link to={item.to} onClick={() => setAccountOpen(false)} className="flex items-center gap-3 px-4 py-3 hover:bg-surface">
                  <Icon name={item.icon} size={20} className="text-brand" />
                  <span className="flex-1">
                    <span className="block text-[15px] font-medium text-ink">{item.label}</span>
                    <span className="block text-sm text-muted">{item.hint}</span>
                  </span>
                  <Icon name="chevronRight" size={18} className="text-muted" />
                </Link>
              </li>
            ))}
          </ul>
          <Button variant="outline" full icon="logout" className="mt-4" onClick={handleLogout}>Log out</Button>
        </BottomSheet>

      </div>
    </ToastProvider>
  );
}
