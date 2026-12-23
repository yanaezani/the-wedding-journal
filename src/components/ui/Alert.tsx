import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/lib/cn';

type AlertTone = 'error' | 'success' | 'info';

const TONES: Record<AlertTone, { className: string; Icon: typeof Info }> = {
  error: { className: 'border-danger/25 bg-danger-soft text-danger', Icon: AlertCircle },
  success: { className: 'border-sage/50 bg-success-soft text-ink', Icon: CheckCircle2 },
  info: { className: 'border-champagne/60 bg-cream text-ink', Icon: Info },
};

export function Alert({
  tone = 'info',
  title,
  children,
  onDismiss,
}: {
  tone?: AlertTone;
  title?: string;
  children?: ReactNode;
  onDismiss?: () => void;
}) {
  const { className, Icon } = TONES[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex gap-3 rounded-xl border p-4 text-sm', className)}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="flex-1 space-y-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div>{children}</div>}
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="-m-1 shrink-0 rounded-full p-1 hover:bg-black/5">
          <X aria-hidden="true" className="size-4" />
          <span className="sr-only">Dismiss</span>
        </button>
      )}
    </div>
  );
}
