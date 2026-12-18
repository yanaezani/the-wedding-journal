/** Returns the aria-describedby id for a form control rendered inside <Field>. */
export function fieldDescribedBy(id: string, error: string | undefined, hint?: string): string | undefined {
  if (error) return `${id}-error`;
  return hint ? `${id}-hint` : undefined;
}
