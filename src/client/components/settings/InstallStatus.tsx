import { InstalledNotice } from './InstalledNotice';
import { InstallPrompt } from './InstallPrompt';
import { IosInstallHint } from './IosInstallHint';
import { BrowserInstallHint } from './BrowserInstallHint';

type Props = {
  isInstalled: boolean;
  canPromptInstall: boolean;
  isIosSafari: boolean;
  onInstall: () => void;
};

export function InstallStatus({ isInstalled, canPromptInstall, isIosSafari, onInstall }: Props) {
  if (isInstalled) {
    return <InstalledNotice />;
  }
  if (canPromptInstall) {
    return <InstallPrompt onInstall={onInstall} />;
  }
  return isIosSafari ? <IosInstallHint /> : <BrowserInstallHint />;
}
