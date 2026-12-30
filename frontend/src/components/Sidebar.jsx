import { Link, NavLink } from 'react-router-dom';
import { Icon } from './Icons';
import Logo from './Logo';
import { Avatar, ButtonLink, CountBadge, cx } from './ui';
import { canPost, displayName, homePathFor } from '../lib/session';

// Laptop navigation (hidden on phones, where the bottom bar is used)
export default function Sidebar({ user, menu, badges, onLogout }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-brand-dark text-white lg:flex">
      <Link to={homePathFor(user.role)} className="px-5 py-5" aria-label="AlumniBridge home">
        <Logo subtitle="RIT Rajaramnagar" />
      </Link>

      {canPost(user.role) && (
        <div className="px-4">
          <ButtonLink to="/create" variant="accent" full icon="plus">Create post</ButtonLink>
        </div>
      )}

      <nav aria-label="Main" className="mt-4 flex-1 overflow-y-auto px-3">
        <ul className="space-y-0.5">
          {menu.map((item) => (
            <li key={item.key}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cx('flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] transition-colors',
                    isActive ? 'bg-white/10 font-semibold text-white' : 'text-white/75 hover:bg-white/5 hover:text-white')
                }
              >
                <Icon name={item.icon} size={20} />
                <span className="flex-1">{item.label}</span>
                <CountBadge count={badges[item.key]} />
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex items-center gap-3 border-t border-white/10 p-4">
        <Avatar name={displayName(user)} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{displayName(user)}</p>
          <p className="truncate text-xs text-white/60">{user.role}</p>
        </div>
        <button type="button" onClick={onLogout} aria-label="Log out" className="flex h-10 w-10 items-center justify-center rounded-full text-white/75 hover:bg-white/10 hover:text-white">
          <Icon name="logout" size={20} />
        </button>
      </div>
    </aside>
  );
}
