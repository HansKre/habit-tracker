import type { UserDto } from '@shared/schemas';
import { AppearanceCard } from '@/components/settings/AppearanceCard';
import { ArchivedHabitsCard } from '@/components/settings/ArchivedHabitsCard';
import { DataPrivacyCard } from '@/components/settings/DataPrivacyCard';
import { InstallCard } from '@/components/settings/InstallCard';
import { ProfileCard } from '@/components/settings/ProfileCard';

type Props = {
  user: UserDto;
};

export function SettingsPage({ user }: Props) {
  return (
    <div className="space-y-6" data-testid="settings-page">
      <div>
        <p className="text-sm font-medium text-primary">Konto & Darstellung</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Einstellungen</h1>
      </div>
      <ProfileCard user={user} />
      <AppearanceCard />
      <InstallCard />
      <ArchivedHabitsCard />
      <DataPrivacyCard />
    </div>
  );
}
