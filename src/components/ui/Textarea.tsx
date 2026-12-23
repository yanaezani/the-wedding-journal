import type { Ref, TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
  ref?: Ref<HTMLTextAreaElement>;
}

export function Textarea({ invalid = false, className, ref, rows = 3, ...props }: TextareaProps) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cn(
        'w-full rounded-xl border bg-white px-4 py-3 text-base text-ink placeholder:text-ink-muted/70 focus:border-champagne-deep focus:outline-none',
        invalid ? 'border-danger' : 'border-line',
        className,
      )}
      {...props}
    />
  );
}
