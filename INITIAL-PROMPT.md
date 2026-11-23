# Initial Prompt

/plan Du bist ein erfahrener Full-Stack-Entwickler und arbeitest in meinem aktuellen Projektordner.

Erstelle ein neues, produktionsreifes Habit-Tracking-Web-App-Projekt mit dem Namen „Habit Tracker“.

## Ziel

Die App ermöglicht angemeldeten Nutzern:

- Eigene Habits anzulegen, zu bearbeiten und zu löschen.
- Für jeden Habit täglich zu markieren, ob er erfolgreich erledigt wurde oder nicht.
- Den aktuellen Tagesstatus und eine einfache Historie bzw. Streak-Ansicht zu sehen.
- Eine moderne, ansprechende Benutzeroberfläche mit Fokus auf gute UX, klare Hierarchie, Animationen und Icons.

Die App soll bewusst klein und wartbar bleiben. Es gibt nur eine Umgebung: Entwicklung lokal, Deployment direkt in die Cloudflare-Produktion. Keine separaten Staging- oder
Production-Umgebungen.

## Technischer Stack

Verwende ausschließlich folgenden Stack:

### Frontend

- Vite
- React mit TypeScript
- TanStack Router für Routing
- TanStack Query für Server-State, Mutations und Caching
- Tailwind CSS
- shadcn/ui als UI-Komponentenbasis
- Framer Motion für Animationen
- lucide-react für Icons
- Zod für Formular- und API-Validierung

### Backend

- Cloudflare Workers
- Hono als Web-Framework
- Hono RPC für typsichere Client-Server-Kommunikation
- Drizzle ORM
- Cloudflare D1 als Datenbank
- Zod für Request- und Response-Validierung

### Authentifizierung

- Google OAuth 2.0 als einziger Login-Provider
- Kein E-Mail-/Passwort-Login
- Keine weiteren Social-Logins
- Sichere Session-Verwaltung über HTTP-only Cookies
- Der Nutzer muss nach dem Login eindeutig identifizierbar sein
- Unerlaubte API-Zugriffe müssen mit 401 beantwortet werden

## Wichtige Vorgaben

1. Nutze so viel CLI wie möglich.
2. Minimiere manuelle Klicks im Browser.
3. Wenn ein interaktiver Login oder eine manuelle Konfiguration zwingend erforderlich ist, stoppe klar und nenne exakt den nächsten Befehl bzw. die nächsten Schritte.
4. Erzeuge alle Konfigurationsdateien, Migrationen, Typen, Tests und Dokumentation automatisch.
5. Verwende TypeScript strict mode.
6. Verwende keine veralteten oder experimentellen APIs.
7. Prüfe nach jeder größeren Änderung mit `npm run typecheck`, `npm run lint` und `npm run test`, sofern vorhanden.
8. Halte den Code modular, lesbar und erweiterbar.
9. Verwende keine Secrets im Code oder in Git. Alle Secrets gehören in `.dev.vars` lokal und als Cloudflare Secrets in der Produktion.
10. Erstelle eine `.env.example` bzw. `.dev.vars.example` mit allen benötigten Variablen.

## Projektstruktur

Erstelle eine monorepo-ähnliche, aber einfache Struktur:

```text
habit-tracker/
  apps/
    web/            # Vite + React Frontend
    api/            # Cloudflare Worker + Hono Backend
  packages/
    shared/         # Geteilte Typen, Zod-Schemas, RPC-Verträge
  drizzle/          # Drizzle Migrationen und Schema
  README.md
  package.json
  pnpm-workspace.yaml
  turbo.json
```

Falls pnpm oder Turborepo für diesen Anwendungsfall unnötig komplex sind, wähle eine schlankere Single-App-Struktur mit klarer Trennung von `src/client`, `src/server` und
`src/shared`. Entscheide dich bewusst für die einfachste wartbare Lösung und erkläre die Wahl kurz.

## Datenmodell

Erstelle ein Drizzle-Schema für D1 mit mindestens folgenden Tabellen:

### users

- id: text, Primary Key, entspricht der stabilen Google-User-ID bzw. einer serverseitig generierten UUID
- google_sub: text, unique
- email: text
- name: text
- avatar_url: text, nullable
- created_at: integer bzw. timestamp
- updated_at: integer bzw. timestamp

### habits

- id: text, Primary Key, UUID
- user_id: text, Foreign Key auf users.id
- name: text
- description: text, nullable
- icon: text, nullable
- color: text, nullable
- target_type: text, Standardwert „daily“
- archived_at: timestamp bzw. integer, nullable
- created_at: timestamp bzw. integer
- updated_at: timestamp bzw. integer

### habit_entries

- id: text, Primary Key, UUID
- habit_id: text, Foreign Key auf habits.id
- user_id: text, Foreign Key auf users.id
- date: text im Format YYYY-MM-DD
- status: text, entweder „success“ oder „missed“
- note: text, nullable
- created_at: timestamp bzw. integer
- updated_at: timestamp bzw. integer

Sorge dafür, dass pro Habit und Datum maximal ein Eintrag existiert. Verwende einen eindeutigen Index auf `(habit_id, date)`.

## API-Design

Erstelle eine typsichere Hono RPC API mit folgenden Endpunkten:

### Auth

- `GET /api/auth/google` — startet Google OAuth
- `GET /api/auth/google/callback` — verarbeitet den OAuth-Callback
- `POST /api/auth/logout` — löscht die Session
- `GET /api/auth/me` — liefert den aktuellen Nutzer oder 401

### Habits

- `GET /api/habits` — alle aktiven Habits des Nutzers
- `POST /api/habits` — neuen Habit anlegen
- `PATCH /api/habits/:id` — Habit aktualisieren
- `DELETE /api/habits/:id` — Habit löschen oder archivieren
- `GET /api/habits/:id/entries` — Einträge eines Habits
- `POST /api/habits/:id/entries` — Tagesstatus setzen bzw. aktualisieren
- `GET /api/habits/today` — Habits inklusive heutigem Status

Alle Eingaben müssen mit Zod validiert werden. Alle Endpunkte außer Auth müssen den authentifizierten Nutzer prüfen. Ein Nutzer darf ausschließlich eigene Habits und Einträge
lesen oder verändern.

## Frontend-Features

Erstelle folgende Seiten und Komponenten:

### Login-Seite

- Modernes, ruhiges Design
- Deutlicher „Mit Google anmelden“-Button
- Kurze Erklärung, wofür die App ist
- Ansprechende Animation beim Laden

### Dashboard / Heute

- Überschrift mit aktuellem Datum
- Liste aller aktiven Habits
- Für jeden Habit:
  - Icon, Name, optionale Beschreibung
  - Zwei klare Aktionen: „Erfolgreich“ und „Nicht erfolgreich“
  - Visueller Zustand für erledigt, verpasst und offen
  - Optimistische UI-Updates mit TanStack Query
  - Animation beim Statuswechsel
- Leerer Zustand mit Call-to-Action zum Anlegen des ersten Habits

### Habit erstellen / bearbeiten

- Modal oder Sheet mit Formular
- Felder: Name, Beschreibung, Icon, Farbe
- Zod-Validierung mit verständlichen Fehlermeldungen
- Erfolgs- und Fehlerfeedback mit Toasts

### Historie / Statistik

- Liste der letzten 30 Tage pro Habit
- Visuelle Darstellung als kleine Heatmap, Kalenderreihe oder Streak-Anzeige
- Einfache Kennzahlen: aktuelle Streak, längste Streak, Erfolgsquote der letzten 30 Tage
- Keine überladenen Charts; klare, schnelle Visualisierung

### Einstellungen / Profil

- Google-Profilbild, Name und E-Mail
- Abmelden
- Optional: archivierte Habits anzeigen und wiederherstellen

## UI/UX-Anforderungen

- Mobile-first, responsive Layout
- Sehr gute Lesbarkeit, ausreichend Kontrast
- Konsistente Abstände, Radien, Typografie und Farben
- Modernes Dark-Mode-fähiges Design; implementiere mindestens Light Mode vollständig und Dark Mode als Toggle bzw. System Preference
- Verwende shadcn/ui-Komponenten für Buttons, Inputs, Dialoge, Dropdowns, Toasts, Cards, Tabs und Empty States
- Verwende lucide-react-Icons für Habits und Aktionen
- Verwende Framer Motion für:
  - Sanftes Erscheinen von Listen
  - Statuswechsel bei Habit-Einträgen
  - Modal- und Sheet-Übergänge
  - Erfolgsmeldungen
- Keine übertriebenen Animationen; alles soll schnell und flüssig wirken
- Optimistische Updates für das Setzen des Tagesstatus
- Fehler müssen sichtbar, verständlich und ohne technischen Jargon sein

## Cloudflare-Konfiguration

Erstelle bzw. aktualisiere:

- `wrangler.toml` oder `wrangler.jsonc`
- D1-Binding mit dem Namen `DB`
- Korrekte Compatibility Date
- Korrekte Route bzw. Worker-Konfiguration
- Production-Deployment per Wrangler
- Keine separaten Environments außer lokal und Production

Erstelle außerdem Skripte in `package.json`:

```json
{
  "scripts": {
    "dev": "…",
    "build": "…",
    "typecheck": "…",
    "lint": "…",
    "test": "…",
    "db:generate": "…",
    "db:migrate:local": "…",
    "db:migrate:remote": "…",
    "deploy": "…"
  }
}
```

## CLI-Workflow

Führe möglichst viele Schritte selbst über die CLI aus:

1. Prüfe zunächst, ob `node`, `pnpm` bzw. `npm`, `git` und `wrangler` verfügbar sind.
2. Installiere alle benötigten Abhängigkeiten.
3. Initialisiere das Projekt, Git-Repository und alle Konfigurationsdateien.
4. Erstelle Drizzle-Schema und Migrationen.
5. Erstelle lokale D1-Datenbank und führe Migrationen lokal aus.
6. Erstelle eine lauffähige Entwicklungsumgebung.
7. Implementiere Frontend, Backend, Auth, Datenmodell und UI vollständig.
8. Führe Typecheck, Lint und Tests aus.
9. Erstelle eine klare README mit:
   - Projektüberblick
   - Voraussetzungen
   - Lokaler Start
   - Cloudflare-Setup
   - Google OAuth Setup
   - D1-Migrationen
   - Deployment
   - Bekannte Limits

## Google OAuth Setup

Konfiguriere Google OAuth möglichst CLI-freundlich:

- Verwende `gcloud` oder die Google Cloud CLI, falls verfügbar.
- Erstelle bzw. aktualisiere einen OAuth Client für Webanwendungen.
- Füge die lokalen und produktiven Redirect-URIs hinzu.
- Speichere Client ID und Client Secret nicht im Repository.
- Lokal: `.dev.vars`
- Cloudflare: `wrangler secret put GOOGLE_CLIENT_ID` und `wrangler secret put GOOGLE_CLIENT_SECRET`
- Wenn eine manuelle Anmeldung in der Google Cloud Console zwingend erforderlich ist, stoppe und gib exakt an:
  - Welche URL ich öffnen muss
  - Welche Redirect URIs ich eintragen muss
  - Welche Werte ich anschließend in welche Dateien oder Secrets eintragen muss

Verwende folgende Redirect-URIs als Ausgangspunkt:

```text
http://localhost:5173/api/auth/google/callback
https://<meine-worker-domain>/api/auth/google/callback
```

Ersetze `<meine-worker-domain>` nach dem ersten Deployment automatisch durch die tatsächliche Cloudflare-Worker-URL, sofern diese über `wrangler` ermittelbar ist.

## Sicherheitsanforderungen

- Session-Cookie: `HttpOnly`, `Secure` in Production, `SameSite=Lax`
- CSRF-Schutz für state-changing Requests
- OAuth State-Parameter gegen CSRF
- Keine offenen Redirects
- Keine secrets in Logs, Git oder Client-Bundle
- Serverseitige Autorisierung für jede Ressource
- Drizzle-Queries immer auf `user_id` einschränken
- Zod-Validierung für alle externen Eingaben

## Deployment

Nach erfolgreichem lokalem Setup:

1. Erstelle bzw. aktualisiere die D1-Datenbank über Wrangler.
2. Führe Migrationen remote aus.
3. Setze die Google OAuth Secrets über Wrangler.
4. Deploye den Worker.
5. Aktualisiere die Google OAuth Redirect URI mit der produktiven URL.
6. Prüfe den Deployment-Status per CLI.
7. Gib mir am Ende die öffentliche URL der App aus.

## Abschlussbericht

Gib mir am Ende einen kompakten Bericht mit:

- Was automatisch erstellt wurde
- Welche Befehle ich selbst ausführen muss
- Welche manuellen Schritte, falls überhaupt, erforderlich sind
- Lokale Entwicklungs-URL
- Produktions-URL
- Datenbankschema
- API-Endpunkte
- Nächste sinnvolle Verbesserungen

Beginne jetzt. Erstelle zunächst einen kurzen Plan, dann setze ihn vollständig um. Frage nur, wenn eine Entscheidung wirklich nicht sinnvoll automatisch getroffen werden kann.
um supplychain attacken zu verhindern, müssen dependencies mindestens 7 werktage alt sein, sämtliche buildscripte von deps müssen blockiert sein.
Mache kleine Commits nach jeder zusammenhängenden Änderungen.

Konkretisierungen:

- nutze pnpm statt npm
- setze code splitting um
- Sauberes Error-Handling bei Mutations
- Fehlgeschlagene Mutations müssen in der UI wiederholbar sein
