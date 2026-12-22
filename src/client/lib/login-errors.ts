const ERROR_MESSAGES: Readonly<Record<string, string>> = {
  oauth_cancelled: 'Die Anmeldung bei Google wurde abgebrochen.',
  oauth_state: 'Die Anmeldeanfrage ist abgelaufen oder ungültig. Bitte versuche es erneut.',
  oauth_exchange: 'Die Anmeldung konnte nicht abgeschlossen werden. Bitte versuche es erneut.',
  oauth_profile: 'Dein Google-Profil konnte nicht bestätigt werden.',
  server_config: 'Die Anmeldung ist serverseitig noch nicht vollständig konfiguriert.',
};

const FALLBACK_MESSAGE = 'Anmeldung fehlgeschlagen.';

export function getLoginErrorMessage(code: string): string {
  // Object.hasOwn: `?error=constructor` must not resolve to an inherited property.
  const message = Object.hasOwn(ERROR_MESSAGES, code) ? ERROR_MESSAGES[code] : undefined;
  return message ?? FALLBACK_MESSAGE;
}
