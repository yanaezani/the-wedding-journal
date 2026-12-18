import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/ui/Logo';
import { ROUTES } from '@/constants/app';
import { useCurrentWorkspace } from '@/hooks/useCurrentWorkspace';
import { useSignOut } from '@/hooks/useSignOut';

export function TopBar() {
  const { wedding } = useCurrentWorkspace();
  const navigate = useNavigate();
  const signOut = useSignOut();

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <div className="lg:hidden">
          <Logo compact />
        </div>
        <p className="hidden truncate font-serif text-xl text-ink lg:block">{wedding.name}</p>
        <Button
          variant="ghost"
          size="sm"
          isLoading={signOut.isPending}
          onClick={() => {
            signOut.mutate(undefined, { onSuccess: () => void navigate(ROUTES.login, { replace: true }) });
          }}
        >
          <LogOut aria-hidden="true" className="size-4" />
          <span className="hidden sm:inline">Sign out</span>
          <span className="sr-only sm:hidden">Sign out</span>
        </Button>
      </div>
    </header>
  );
}
