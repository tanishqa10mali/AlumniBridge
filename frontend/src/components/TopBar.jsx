import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from './Icons';
import Logo from './Logo';
import { Avatar, CountBadge, cx } from './ui';
import { displayName, homePathFor } from '../lib/session';

export default function TopBar({ user, badges, onOpenAccount }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const term = q.trim();
    if (term) navigate(`/search?q=${encodeURIComponent(term)}`);
  };

  const iconBtn = 'relative flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10';

  return (
    <header className="sticky top-0 z-30 bg-brand pt-safe text-white">
      <div className="flex h-14 items-center gap-1 px-3 lg:px-6">
        {/* Phones: logo on the left */}
        <Link to={homePathFor(user.role)} aria-label="AlumniBridge home" className="mr-auto lg:hidden">
          <Logo />
        </Link>

        {/* Laptops: a real search box (the side bar carries the logo) */}
        <form onSubmit={submit} role="search" className="mr-auto hidden w-full max-w-md lg:block">
          <label className="relative block">
            <span className="sr-only">Search alumni, skills or posts</span>
            <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/60" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search alumni, skills or posts"
              className="h-10 w-full rounded-lg bg-white/10 pl-10 pr-3 text-white placeholder:text-white/60 focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/40"
            />
          </label>
        </form>

        <Link to="/search" aria-label="Search" className={cx(iconBtn, 'lg:hidden')}>
          <Icon name="search" />
        </Link>
        <Link to="/notifications" aria-label="Notifications" className={iconBtn}>
          <Icon name="bell" />
          <span className="absolute right-1.5 top-1.5"><CountBadge count={badges.notifications} /></span>
        </Link>
        <button type="button" onClick={onOpenAccount} aria-label="Menu and account" className={iconBtn}>
          <Avatar name={displayName(user)} size="sm" />
        </button>
      </div>
    </header>
  );
}
