import type { ReactNode } from 'react';
import { Field } from '@/components/ui/Field';
import { Input, type InputProps } from '@/components/ui/Input';
import { Select, type SelectProps } from '@/components/ui/Select';
import { Textarea, type TextareaProps } from '@/components/ui/Textarea';
import { fieldDescribedBy } from '@/utils/fieldDescribedBy';

interface FieldMeta {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string;
  optional?: boolean;
}

/** Label + input + hint/error in one, wired for screen readers. Spread react-hook-form's register() into it. */
export function TextField({
  id,
  label,
  error,
  hint,
  optional,
  ...inputProps
}: FieldMeta & Omit<InputProps, 'id'>) {
  return (
    <Field id={id} label={label} error={error} optional={optional} {...(hint ? { hint } : {})}>
      <Input id={id} invalid={!!error} aria-describedby={fieldDescribedBy(id, error, hint)} {...inputProps} />
    </Field>
  );
}

export function MoneyField(props: FieldMeta & Omit<InputProps, 'id' | 'type'>) {
  return <TextField inputMode="decimal" placeholder="0.00" autoComplete="off" {...props} />;
}

export function SelectField({
  id,
  label,
  error,
  hint,
  optional,
  ...selectProps
}: FieldMeta & Omit<SelectProps, 'id'>) {
  return (
    <Field id={id} label={label} error={error} optional={optional} {...(hint ? { hint } : {})}>
      <Select
        id={id}
        invalid={!!error}
        aria-describedby={fieldDescribedBy(id, error, hint)}
        {...selectProps}
      />
    </Field>
  );
}

export function TextareaField({
  id,
  label,
  error,
  hint,
  optional,
  ...textareaProps
}: FieldMeta & Omit<TextareaProps, 'id'>) {
  return (
    <Field id={id} label={label} error={error} optional={optional} {...(hint ? { hint } : {})}>
      <Textarea
        id={id}
        invalid={!!error}
        aria-describedby={fieldDescribedBy(id, error, hint)}
        {...textareaProps}
      />
    </Field>
  );
}

/** Buttons row at the end of dialogs/forms. */
export function FormActions({ children }: { children: ReactNode }) {
  return <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{children}</div>;
}
