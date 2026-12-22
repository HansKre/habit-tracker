# Habit Tracker

Eine schlanke, produktionsreife Full-Stack-Web-App zum Aufbau und Verfolgen täglicher Gewohnheiten.

## Projektüberblick

**Habit Tracker** ermöglicht angemeldeten Nutzern:

- Tägliche Habits anzulegen, zu bearbeiten, zu archivieren und wiederherzustellen.
- Den Tagesstatus pro Habit mit optimistischen UI-Updates als **Erfolgreich** oder **Nicht erfolgreich** zu markieren.
- Die letzten **30 Tage** als kompakte Verlaufsansicht inklusive **aktueller Streak**, **längster Streak** und **30-Tage-Erfolgsquote** einzusehen.
- Zwischen **System**, **Hell** und **Dunkel** zu wechseln.

### Technischer Stack

- **Frontend**: Vite, React, TypeScript (strict), TanStack Router, TanStack Query, Tailwind CSS, shadcn/ui-Komponentenbasis (Radix Primitives), Framer Motion, lucide-react, Zod, Sonner
- **Backend**: Cloudflare Workers, Hono, Hono RPC (`hc<AppType>`), Drizzle ORM, Cloudflare D1, Zod
- **Authentifizierung**: Google OAuth 2.0 (Authorization Code + PKCE `S256`) mit serverseitigen D1-Sessions und `HttpOnly`-Cookies
- **Supply-Chain-Schutz**: Konfiguriert in `pnpm-workspace.yaml` (`minimumReleaseAge: 14400` = 10 Tage / mindestens 7 Werktage, `minimumReleaseAgeStrict: true`, `ignoreScripts: true`)

### Projektstruktur

```text
habit-tracking/
  src/
    shared/     # Zod-Schemas, DTO-Typen und reine Streak-/Statistik-Logik
    server/     # Cloudflare Worker, Hono-API, Auth/CSRF-Middleware, Drizzle-Schema
    client/     # Vite + React SPA, TanStack Router/Query, UI-Komponenten & Seiten
  drizzle/      # Generierte Drizzle SQLite/D1-Migrationen
  tests/        # Vitest Unit- & D1-API-Integrationstests
  wrangler.jsonc
  pnpm-workspace.yaml
```

Für diese Anwendung wurde bewusst eine schlanke **Single-App-Struktur** mit `pnpm` statt eines Turborepo-Monorepos gewählt: Frontend, Shared-Contracts und Worker liegen typensicher in einem Projekt, Hono RPC nutzt direkte Type-Imports ohne separaten Build-Schritt und es gibt genau eine lokale Entwicklungsumgebung sowie ein direktes Produktions-Deployment.

---

## Voraussetzungen

- **Node.js** (>= 22 empfohlen)
- **pnpm** (`>= 10` / getestet mit `12.21.0`)
- **Cloudflare-Konto** (für D1-Datenbank und Worker-Deployment)
- **Google Cloud Projekt** (für Google OAuth 2.0 Credentials)

Abhängigkeiten installieren:

```bash
pnpm install
```

---

## Lokaler Start

1. Lokale Secrets-Datei aus der Vorlage erstellen:

```bash
cp .dev.vars.example .dev.vars
```

2. Werte in `.dev.vars` eintragen:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `SESSION_SECRET` (mindestens 32 zufällige Zeichen, z. B. via `openssl rand -hex 32`)
   - `APP_URL=http://localhost:5173`

3. Lokale D1-Migrationen ausführen:

```bash
pnpm db:migrate:local
```

4. Entwicklungsserver starten (Vite auf Port `5173` mit Proxy `/api` -> Wrangler auf `8787`):

```bash
pnpm dev
```

Die App läuft lokal unter **`http://localhost:5173`**.

---

## Google OAuth Setup

1. Öffne die [Google Cloud Console – Credentials](https://console.cloud.google.com/apis/credentials) (ggf. zuerst unter _OAuth consent screen_ den App-Namen, Support-E-Mail und Testnutzer bzw. Veröffentlichung konfigurieren).
2. Wähle **Create Credentials → OAuth client ID → Web application**.
3. Trage unter **Authorized redirect URIs** ein:
   - Lokal: `http://localhost:5173/api/auth/google/callback`
   - Produktion: `https://<deine-worker-domain>/api/auth/google/callback`
4. Übernimm **Client ID** und **Client Secret** in `.dev.vars` (lokal) sowie als Cloudflare Secrets (Produktion).

---

## Cloudflare-Setup & D1-Migrationen

1. Bei Cloudflare anmelden:

```bash
npx wrangler login
```

2. D1-Datenbank anlegen:

```bash
npx wrangler d1 create habit-tracker-db
```

3. Die ausgegebene `database_id` in `wrangler.jsonc` unter `d1_databases[0].database_id` eintragen.

4. Migrationen erzeugen (bei Schema-Änderungen) und anwenden:

```bash
pnpm db:generate
pnpm db:migrate:local
pnpm db:migrate:remote
```

---

## Deployment (Produktion)

1. Produktions-Secrets in Cloudflare hinterlegen:

```bash
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put SESSION_SECRET
```

_(Optional, falls eine feste benutzerdefinierte Domain genutzt wird: `npx wrangler secret put APP_URL`)_

2. Build & Deployment ausführen:

```bash
pnpm deploy
```

3. Nach dem ersten Deployment die von Wrangler ausgegebene `https://*.workers.dev`-URL als autorisierte Redirect-URI (`https://<deine-worker-domain>/api/auth/google/callback`) in der Google Cloud Console ergänzen.

---

## Skripte

| Befehl                   | Beschreibung                                                  |
| ------------------------ | ------------------------------------------------------------- |
| `pnpm dev`               | Startet Vite (`5173`) und `wrangler dev` (`8787`) parallel    |
| `pnpm build`             | Führt Typecheck und Vite-Produktionsbuild (`dist/client`) aus |
| `pnpm typecheck`         | TypeScript strict check für Client, Shared und Server         |
| `pnpm lint`              | ESLint-Prüfung über alle TypeScript/TSX-Dateien               |
| `pnpm test`              | Führt Unit- und D1-API-Tests via Vitest aus                   |
| `pnpm db:generate`       | Erzeugt neue Drizzle-Migrationen in `drizzle/`                |
| `pnpm db:migrate:local`  | Wendet Migrationen auf die lokale D1-Datenbank an             |
| `pnpm db:migrate:remote` | Wendet Migrationen auf die Produktions-D1-Datenbank an        |
| `pnpm deploy`            | Baut Frontend und deployt Worker + Static Assets              |

---

## Bekannte Limits

- **Tagesbasiertes Zielmodell**: Habits unterstützen aktuell das tägliche Ziel (`target_type = "daily"`). Wöchentliche Quoten (z. B. 3× pro Woche) sind als Erweiterung vorbereitet, aber noch nicht im UI aktiv.
- **Zeitzone**: Das Tagesdatum (`YYYY-MM-DD`) wird im Browser anhand der lokalen Zeitzone des Nutzers ermittelt und an die API übergeben.
- **Lokale D1-Replikation**: Lokale Daten unter `.wrangler/` sind strikt von der entfernten Cloudflare-D1-Datenbank getrennt.
