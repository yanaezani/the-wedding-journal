import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { fieldDescribedBy } from '@/utils/fieldDescribedBy';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { getErrorMessage } from '@/lib/errors';
import { createWeddingSchema, type CreateWeddingValues } from '@/schemas/wedding';

const ROLE_OPTIONS = [
  { value: 'bride', label: "I'm the bride" },
  { value: 'groom', label: "I'm the groom" },
] as const;

const EVENT_DATE_FIELDS = [
  { name: 'tunangDate', label: 'Tunang (engagement)' },
  { name: 'nikahDate', label: 'Nikah (solemnisation)' },
  { name: 'majlisDate', label: 'Majlis (reception)' },
] as const;

interface CreateWeddingFormProps {
  defaultDisplayName: string;
  onSubmit: (values: CreateWeddingValues) => Promise<void>;
}

export function CreateWeddingForm({ defaultDisplayName, onSubmit }: CreateWeddingFormProps) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateWeddingValues>({
    resolver: zodResolver(createWeddingSchema),
    defaultValues: {
      weddingName: '',
      myRole: 'bride',
      myDisplayName: defaultDisplayName,
      brideName: '',
      groomName: '',
      tunangDate: '',
      nikahDate: '',
      majlisDate: '',
    },
  });

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values);
    } catch (error) {
      setError('root', { message: getErrorMessage(error) });
    }
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-6">
      {errors.root?.message && <Alert tone="error">{errors.root.message}</Alert>}

      <section className="flex flex-col gap-4">
        <Field
          id="wedding-name"
          label="Name of your journal"
          error={errors.weddingName?.message}
          hint="For example, your names together. You can change it later."
        >
          <Input
            id="wedding-name"
            invalid={!!errors.weddingName}
            aria-describedby={fieldDescribedBy(
              'wedding-name',
              errors.weddingName?.message,
              'For example, your names together. You can change it later.',
            )}
            {...register('weddingName')}
          />
        </Field>
        <Controller
          control={control}
          name="myRole"
          render={({ field }) => (
            <SegmentedControl
              name="my-role"
              legend="Who are you?"
              options={ROLE_OPTIONS}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <Field id="my-name" label="Your display name" error={errors.myDisplayName?.message}>
          <Input
            id="my-name"
            autoComplete="name"
            invalid={!!errors.myDisplayName}
            aria-describedby={fieldDescribedBy('my-name', errors.myDisplayName?.message)}
            {...register('myDisplayName')}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="bride-name" label="Bride's name" optional error={errors.brideName?.message}>
            <Input id="bride-name" invalid={!!errors.brideName} {...register('brideName')} />
          </Field>
          <Field id="groom-name" label="Groom's name" optional error={errors.groomName?.message}>
            <Input id="groom-name" invalid={!!errors.groomName} {...register('groomName')} />
          </Field>
        </div>
      </section>

      <section className="flex flex-col gap-4 border-t border-line pt-6">
        <div>
          <h2 className="text-2xl">Your milestones</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Add the dates you already know. Leave the rest empty and fill them in later.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {EVENT_DATE_FIELDS.map(({ name, label }) => (
            <Field key={name} id={name} label={label} optional error={errors[name]?.message}>
              <Input id={name} type="date" invalid={!!errors[name]} {...register(name)} />
            </Field>
          ))}
        </div>
      </section>

      <Button type="submit" fullWidth isLoading={isSubmitting}>
        Begin our journal
      </Button>
    </form>
  );
}
