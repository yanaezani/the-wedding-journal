import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { fieldDescribedBy } from '@/utils/fieldDescribedBy';
import { Input } from '@/components/ui/Input';
import { getErrorMessage } from '@/lib/errors';
import { weddingProfileSchema, type WeddingProfileValues } from '@/schemas/wedding';

interface WeddingProfileFormProps {
  defaultValues: WeddingProfileValues;
  onSubmit: (values: WeddingProfileValues) => Promise<void>;
}

export function WeddingProfileForm({ defaultValues, onSubmit }: WeddingProfileFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty, isSubmitSuccessful },
  } = useForm<WeddingProfileValues>({ resolver: zodResolver(weddingProfileSchema), defaultValues });

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values);
      reset(values);
    } catch (error) {
      setError('root', { message: getErrorMessage(error) });
    }
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      {errors.root?.message && <Alert tone="error">{errors.root.message}</Alert>}
      {isSubmitSuccessful && !isDirty && !errors.root && <Alert tone="success">Wedding details saved.</Alert>}
      <Field id="profile-name" label="Journal name" error={errors.name?.message}>
        <Input
          id="profile-name"
          invalid={!!errors.name}
          aria-describedby={fieldDescribedBy('profile-name', errors.name?.message)}
          {...register('name')}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="profile-bride" label="Bride's name" optional error={errors.brideName?.message}>
          <Input id="profile-bride" invalid={!!errors.brideName} {...register('brideName')} />
        </Field>
        <Field id="profile-groom" label="Groom's name" optional error={errors.groomName?.message}>
          <Input id="profile-groom" invalid={!!errors.groomName} {...register('groomName')} />
        </Field>
      </div>
      <div>
        <Button type="submit" isLoading={isSubmitting} disabled={!isDirty}>
          Save details
        </Button>
      </div>
    </form>
  );
}
