import { cn } from '@/lib/cn';

interface ProgressBarProps {
  value: number;
  label: string;
  tone?: 'ink' | 'sage' | 'danger';
}

const TONES = { ink: 'bg-ink', sage: 'bg-sage', danger: 'bg-danger' } as const;

/** Accessible progress bar; value is a 0-100 percentage. */
export function ProgressBar({ value, label, tone = 'ink' }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className="h-2 w-full overflow-hidden rounded-full bg-cream"
    >
      <div
        className={cn('h-full rounded-full transition-[width]', TONES[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
