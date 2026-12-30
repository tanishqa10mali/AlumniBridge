import { NavLink } from 'react-router-dom';
import { Icon } from './Icons';
import { CountBadge, cx } from './ui';

// Phone navigation: five tabs, with the gold Post button raised in the middle.
export default function BottomNav({ tabs, badges }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-safe lg:hidden">
      <ul className="mx-auto flex max-w-xl items-end justify-around px-1">
        {tabs.map((tab) => (
          <li key={tab.key} className="flex-1">
            {tab.primary ? (
              <NavLink to={tab.to} aria-label="Create post" className="flex justify-center pb-1.5">
                <span className="-mt-5 flex h-14 w-14 items-center justify-center rounded-full bg-gold text-brand-dark shadow-md ring-4 ring-white">
                  <Icon name="plus" size={28} strokeWidth={2.5} />
                </span>
              </NavLink>
            ) : (
              <NavLink
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  cx('relative flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium',
                    isActive ? 'text-brand-dark' : 'text-muted')
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-gold" />}
                    <span className="relative">
                      <Icon name={tab.icon} size={22} strokeWidth={isActive ? 2.4 : 2} />
                      <span className="absolute -right-2.5 -top-1.5"><CountBadge count={badges[tab.key]} /></span>
                    </span>
                    {tab.label}
                  </>
                )}
              </NavLink>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
