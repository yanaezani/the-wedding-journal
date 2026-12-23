import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface StatTileProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  emphasis?: boolean;
}

export function StatTile({ label, value, hint, emphasis = false }: StatTileProps) {
  return (
    <div className={cn('rounded-2xl border border-line p-4', emphasis ? 'bg-cream/70' : 'bg-white')}>
      <p className="text-xs tracking-wide text-ink-muted uppercase">{label}</p>
      <p className="mt-1 font-serif text-2xl text-ink lining-nums tabular-nums sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}
