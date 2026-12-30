import { Icon } from '../components/Icons';
import { Card, PageContainer, PageHeader } from '../components/ui';

// Placeholder for screens that are planned but not built yet.
// It lists what the screen will contain, so the whole team can see the plan inside the app.
export default function ComingSoon({ title, icon = 'sparkles', summary, items = [] }) {
  return (
    <PageContainer>
      <PageHeader title={title} />
      <Card className="text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-tint text-brand">
          <Icon name={icon} size={24} />
        </span>
        <p className="mt-3 font-semibold text-brand-dark">This screen is next in the build</p>
        {summary && <p className="mx-auto mt-1 max-w-md text-sm text-muted">{summary}</p>}
        {items.length > 0 && (
          <ul className="mx-auto mt-4 max-w-md space-y-2 text-left text-sm text-ink">
            {items.map((item) => (
              <li key={item} className="flex gap-2">
                <Icon name="check" size={16} className="mt-0.5 shrink-0 text-success" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </PageContainer>
  );
}
