import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { SettingsCard } from './SettingsCard';

export function DataPrivacyCard() {
  return (
    <SettingsCard
      testId="data-privacy-card"
      title="Datenschutz"
      description="Welche Daten gespeichert werden und wie lokale Daten gelöscht werden."
    >
      <Button asChild variant="outline" size="sm">
        <Link to="/privacy">Datenschutzhinweise lesen</Link>
      </Button>
    </SettingsCard>
  );
}
