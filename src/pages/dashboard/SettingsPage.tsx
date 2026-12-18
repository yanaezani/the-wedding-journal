import { useNavigate } from 'react-router';
import { PartnerInvitationPanel } from '@/components/settings/PartnerInvitationPanel';
import { WeddingProfileForm } from '@/components/settings/WeddingProfileForm';
import { Button } from '@/components/ui/Button';
import { Card, CardDescription, CardTitle } from '@/components/ui/Card';
import { ROUTES } from '@/constants/app';
import { useAuth } from '@/hooks/useAuth';
import { useCurrentWorkspace } from '@/hooks/useCurrentWorkspace';
import { useSignOut } from '@/hooks/useSignOut';
import { useUpdateWeddingProfile } from '@/hooks/useWorkspace';

export function SettingsPage() {
  const workspace = useCurrentWorkspace();
  const { user } = useAuth();
  const updateProfile = useUpdateWeddingProfile(workspace.wedding.id);
  const signOut = useSignOut();
  const navigate = useNavigate();

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-4xl sm:text-5xl">Settings</h1>
        <p className="mt-2 text-ink-muted">Your wedding details, partner and account.</p>
      </header>

      <Card>
        <CardTitle>Wedding details</CardTitle>
        <CardDescription>Shared with your partner.</CardDescription>
        <div className="mt-5">
          <WeddingProfileForm
            defaultValues={{
              name: workspace.wedding.name,
              brideName: workspace.wedding.brideName,
              groomName: workspace.wedding.groomName,
            }}
            onSubmit={async (values) => {
              await updateProfile.mutateAsync(values);
            }}
          />
        </div>
      </Card>

      <PartnerInvitationPanel workspace={workspace} />

      <Card>
        <CardTitle>Account</CardTitle>
        <CardDescription>
          Signed in as <span className="break-all text-ink">{user?.email}</span>
        </CardDescription>
        <div className="mt-5">
          <Button
            variant="secondary"
            isLoading={signOut.isPending}
            onClick={() => {
              signOut.mutate(undefined, { onSuccess: () => void navigate(ROUTES.login, { replace: true }) });
            }}
          >
            Sign out
          </Button>
        </div>
      </Card>
    </div>
  );
}
