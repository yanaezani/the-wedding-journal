import { NavLink } from 'react-router';
import { Logo } from '@/components/ui/Logo';
import { AVAILABLE_NAVIGATION } from '@/constants/navigation';
import { cn } from '@/lib/cn';

export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-cream/40 px-4 py-6 lg:flex">
      <div className="px-3">
        <Logo compact />
      </div>
      <nav aria-label="Main" className="mt-8 flex flex-col gap-1">
        {AVAILABLE_NAVIGATION.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/app'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
                isActive
                  ? 'bg-white font-medium text-ink'
                  : 'text-ink-muted hover:bg-white/60 hover:text-ink',
              )
            }
          >
            <Icon aria-hidden="true" className="size-4.5" strokeWidth={1.6} />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
