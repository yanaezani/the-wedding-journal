import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Logo } from '@/components/ui/Logo';
import { APP_TAGLINE } from '@/constants/app';

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-ivory">
      <header className="px-6 pt-8 text-center">
        <Link to="/" className="inline-block">
          <Logo />
        </Link>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 py-8 sm:items-center">
        <div className="w-full max-w-md rounded-(--radius-card) border border-line bg-white p-6 sm:p-8">
          <h1 className="text-center text-3xl text-ink sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 text-center text-sm text-ink-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </main>
      <footer className="pb-8 text-center font-serif text-ink-muted italic">{APP_TAGLINE}</footer>
    </div>
  );
}
