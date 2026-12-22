import { LogOut } from 'lucide-react';
import type { UserDto } from '@shared/schemas';
import { UserAvatar } from '@/components/UserAvatar';
import { Button } from '@/components/ui/button';
import { useLogout } from '@/lib/queries';
import { SettingsCard } from './SettingsCard';

type Props = {
  user: UserDto;
};

export function ProfileCard({ user }: Props) {
  const logout = useLogout();
  return (
    <SettingsCard
      testId="profile-card"
      title="Profil"
      description="Du bist mit deinem Google-Konto angemeldet."
      contentClassName="space-y-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <UserAvatar user={user} className="h-14 w-14" fallbackClassName="text-base" />
          <div className="min-w-0">
            <p className="truncate text-base font-semibold">{user.name}</p>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <Button
          variant="outline"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
          className="w-full sm:w-auto"
        >
          <LogOut className="h-4 w-4" />
          {logout.isPending ? 'Meldet ab…' : 'Abmelden'}
        </Button>
      </div>
    </SettingsCard>
  );
}
