import { Separator } from '@/components/ui/separator';
import { usePwa } from '@/lib/pwa';
import { ConnectionStatus } from './ConnectionStatus';
import { InstallStatus } from './InstallStatus';
import { SettingsCard } from './SettingsCard';
import { UpdateAvailableNotice } from './UpdateAvailableNotice';

export function InstallCard() {
  const {
    isOnline,
    isInstalled,
    canPromptInstall,
    isIosSafari,
    updateAvailable,
    promptInstall,
    applyUpdate,
  } = usePwa();

  return (
    <SettingsCard
      testId="install-card"
      title="App & Installation"
      description="Nutze Habit Tracker als installierte App mit schnellem Start und Offline-Lesemodus."
      contentClassName="space-y-4"
    >
      {updateAvailable ? <UpdateAvailableNotice onApplyUpdate={applyUpdate} /> : null}
      <InstallStatus
        isInstalled={isInstalled}
        canPromptInstall={canPromptInstall}
        isIosSafari={isIosSafari}
        onInstall={() => void promptInstall()}
      />
      <Separator />
      <ConnectionStatus isOnline={isOnline} />
    </SettingsCard>
  );
}
