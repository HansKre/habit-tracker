import { useInstallPromptEffect, useOnlineStatusEffect, useServiceWorkerEffect } from '@/lib/pwa';
import { useApplyTheme } from '@/lib/theme';

/** Global side effects (theme, connectivity, install prompt, service worker). Renders nothing. */
export function AppEffects() {
  useApplyTheme();
  useOnlineStatusEffect();
  useInstallPromptEffect();
  useServiceWorkerEffect();
  return null;
}
