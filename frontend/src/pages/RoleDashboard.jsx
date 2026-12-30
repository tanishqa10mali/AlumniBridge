import { Link } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { Card, PageContainer } from '../components/ui';
import { ROLE, firstName, getUser, navFor } from '../lib/session';

const BLURB = {
  [ROLE.STUDENT]: 'Find alumni, mentors and opportunities.',
  [ROLE.ALUMNI]: 'Stay connected with your batch and help students.',
  [ROLE.FACULTY]: 'Follow department achievements and connect with alumni.',
  [ROLE.DEPT_ADMIN]: 'Review registrations and manage your department.',
  [ROLE.MAIN_ADMIN]: 'Manage department admins.',
};

// First version: shortcuts to every screen the role can use.
// It becomes the personalised dashboard (completion ring, mentor suggestions,
// birthdays, updates) when those features are built.
export default function RoleDashboard() {
  const user = getUser();
  const { menu } = navFor(user.role);
  const tiles = menu.filter((item) => item.key !== 'dashboard' && item.key !== 'superAdmin');

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold text-brand-dark">Hello, {firstName(user)}</h1>
      <p className="mt-1 text-[15px] text-muted">{BLURB[user.role]}</p>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map((item) => (
          <Link key={item.key} to={item.to} className="flex flex-col gap-2 rounded-xl border border-line bg-white p-4 transition-colors hover:border-brand-mid">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-tint text-brand">
              <Icon name={item.icon} size={20} />
            </span>
            <span className="font-semibold text-ink">{item.label}</span>
            <span className="text-sm leading-snug text-muted">{item.hint}</span>
          </Link>
        ))}
      </div>

      <Card className="mt-5">
        <p className="text-sm text-muted">
          This page will grow into your personalised dashboard: profile completion, mentor suggestions, birthdays and weekly updates.
        </p>
      </Card>
    </PageContainer>
  );
}
