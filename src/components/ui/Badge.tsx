import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type BadgeTone = 'neutral' | 'rose' | 'sage' | 'champagne' | 'danger';

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-cream text-ink',
  rose: 'bg-rose/40 text-ink',
  sage: 'bg-sage/35 text-ink',
  champagne: 'bg-champagne/45 text-ink',
  danger: 'bg-danger-soft text-danger',
};

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', TONES[tone])}
    >
      {children}
    </span>
  );
}
