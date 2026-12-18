import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RegisterForm } from '@/components/auth/RegisterForm';

async function fillForm(password: string, confirmPassword: string) {
  await userEvent.type(screen.getByLabelText('Your name'), 'Test Bride');
  await userEvent.type(screen.getByLabelText('Email'), 'bride@example.com');
  await userEvent.type(screen.getByLabelText('Password'), password);
  await userEvent.type(screen.getByLabelText('Confirm password'), confirmPassword);
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
}

describe('RegisterForm', () => {
  it('rejects mismatched passwords', async () => {
    const onSubmit = vi.fn();
    render(<RegisterForm onSubmit={onSubmit} />);

    await fillForm('password1', 'password2');

    expect(await screen.findByText('Passwords do not match.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects weak passwords', async () => {
    render(<RegisterForm onSubmit={vi.fn()} />);

    await fillForm('abcdefgh', 'abcdefgh');

    expect(await screen.findByText('Include at least one number.')).toBeInTheDocument();
  });

  it('submits valid details', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<RegisterForm onSubmit={onSubmit} />);

    await fillForm('password1', 'password1');

    expect(onSubmit).toHaveBeenCalledWith({
      displayName: 'Test Bride',
      email: 'bride@example.com',
      password: 'password1',
      confirmPassword: 'password1',
    });
  });
});
