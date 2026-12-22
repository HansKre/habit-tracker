import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

type SectionProps = {
  title: string;
  children: ReactNode;
};

function PrivacySection({ title, children }: SectionProps) {
  return (
    <section className="space-y-2" data-testid="privacy-section">
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background px-4 py-10" data-testid="privacy-page">
      <div className="mx-auto max-w-2xl space-y-6">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/">
            <ArrowLeft className="h-4 w-4" />
            Zurück
          </Link>
        </Button>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Datenschutzhinweise</h1>

        <Card>
          <CardContent className="space-y-6 p-6" data-testid="privacy-content">
            <PrivacySection title="Verantwortlicher">
              <p>
                [Name und Anschrift des Verantwortlichen]
                <br />
                Kontakt: [E-Mail-Adresse]
              </p>
            </PrivacySection>

            <PrivacySection title="Welche Daten gespeichert werden">
              <ul className="list-disc space-y-1 pl-5">
                <li>Google-Konto-Kennung (sub), E-Mail-Adresse, Name und Profilbild-URL</li>
                <li>Deine Habits (Name, Beschreibung, Symbol, Farbe, Typ)</li>
                <li>Tageseinträge (Status, Zählerwert) und deine Notizen</li>
                <li>Sitzungsdaten (gehashte Sitzungskennung und Ablaufzeit)</li>
              </ul>
            </PrivacySection>

            <PrivacySection title="Zweck">
              <p>
                Die Daten werden ausschließlich verwendet, um dir die Habit-Tracker-Funktionen
                bereitzustellen: Anmeldung, Speichern deiner Einträge und Berechnung von
                Statistiken. Es findet kein Tracking, keine Werbung und keine Weitergabe an Dritte
                zu anderen Zwecken statt.
              </p>
            </PrivacySection>

            <PrivacySection title="Anmeldung über Google">
              <p>
                Die Anmeldung erfolgt über Google OAuth. Dabei übermittelt Google nach deiner
                Zustimmung Kontokennung, E-Mail-Adresse, Name und Profilbild. Es gelten zusätzlich
                die Datenschutzbestimmungen von Google.
              </p>
            </PrivacySection>

            <PrivacySection title="Hosting">
              <p>
                Die App läuft auf Cloudflare Workers; die Daten liegen in einer Cloudflare-D1-
                Datenbank. Cloudflare verarbeitet dabei technisch notwendige Verbindungsdaten
                (z. B. IP-Adresse).
              </p>
            </PrivacySection>

            <PrivacySection title="Cookies">
              <p>
                Es wird ein technisch notwendiges Sitzungs-Cookie gesetzt, das 14 Tage gültig ist
                und beim Abmelden gelöscht wird. Während der Anmeldung wird kurzzeitig (10 Minuten)
                ein Cookie zum Schutz des Anmeldevorgangs verwendet.
              </p>
            </PrivacySection>

            <PrivacySection title="Offline-Speicher auf deinem Gerät">
              <p>
                Damit die App offline lesbar ist, werden zuletzt geladene Daten (inklusive Notizen
                und E-Mail-Adresse) im Browser-Cache deines Geräts gespeichert. Dieser Cache wird
                beim Abmelden gelöscht – auch ohne Internetverbindung. Die Design-Einstellung wird
                im lokalen Speicher des Browsers abgelegt.
              </p>
            </PrivacySection>

            <PrivacySection title="Deine Rechte">
              <p>
                Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der
                Verarbeitung, Datenübertragbarkeit und Widerspruch sowie das Recht auf Beschwerde
                bei einer Datenschutz-Aufsichtsbehörde. Wende dich dazu an die oben genannte
                Kontaktadresse.
              </p>
            </PrivacySection>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
