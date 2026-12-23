import { NavLink } from 'react-router';
import { MOBILE_NAVIGATION } from '@/constants/navigation';
import { cn } from '@/lib/cn';

export function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ivory/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto flex max-w-md justify-around">
        {MOBILE_NAVIGATION.map(({ label, shortLabel, path, icon: Icon }) => (
          <li key={path} className="flex-1">
            <NavLink
              to={path}
              end={path === '/app'}
              className={({ isActive }) =>
                cn(
                  'flex min-h-16 flex-col items-center justify-center gap-1 text-[0.7rem]',
                  isActive ? 'font-medium text-ink' : 'text-ink-muted',
                )
              }
            >
              <Icon aria-hidden="true" className="size-5" strokeWidth={1.6} />
              {shortLabel ?? label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
