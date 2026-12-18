import { cn } from '@/lib/cn';
import { APP_NAME } from '@/constants/app';

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-serif text-ink', className)}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 text-champagne-deep">
        <path d="M12 2 L20 12 L12 22 L4 12 Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <span className={compact ? 'text-lg' : 'text-xl'}>{APP_NAME}</span>
    </span>
  );
}
