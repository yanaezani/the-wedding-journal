import type { InputHTMLAttributes, Ref } from 'react';
import { cn } from '@/lib/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  ref?: Ref<HTMLInputElement>;
}

export function Input({ invalid = false, className, ref, ...props }: InputProps) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        'min-h-11 w-full rounded-xl border bg-white px-4 text-base text-ink transition-colors placeholder:text-ink-muted/70 focus:border-champagne-deep focus:outline-none',
        invalid ? 'border-danger' : 'border-line',
        className,
      )}
      {...props}
    />
  );
}
