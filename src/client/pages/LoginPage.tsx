import { Link } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { CheckCircle2, Flame, ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const ERROR_MESSAGES: Record<string, string> = {
  oauth_cancelled: 'Die Anmeldung bei Google wurde abgebrochen.',
  oauth_state: 'Die Anmeldeanfrage ist abgelaufen oder ungültig. Bitte versuche es erneut.',
  oauth_exchange: 'Die Anmeldung konnte nicht abgeschlossen werden. Bitte versuche es erneut.',
  oauth_profile: 'Dein Google-Profil konnte nicht bestätigt werden.',
  server_config: 'Die Anmeldung ist serverseitig noch nicht vollständig konfiguriert.',
};

function GoogleMark() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function LoginPage() {
  const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
  const errorCode = params.get('error');
  const errorMessage = errorCode ? ERROR_MESSAGES[errorCode] ?? 'Anmeldung fehlgeschlagen.' : null;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_hsl(var(--primary)/0.14),_transparent_55%)]"
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative w-full max-w-md"
      >
        <Card className="border-border/80 shadow-xl">
          <CardContent className="space-y-6 p-7 sm:p-8">
            <div className="space-y-3 text-center">
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 320, damping: 22 }}
                className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/12 text-primary"
              >
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </motion.div>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Habit Tracker</h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Baue nachhaltige Tagesroutinen auf, hake deine Fortschritte mit einem Klick ab und
                behalte deine Streaks klar im Blick.
              </p>
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                {errorMessage}
              </div>
            ) : null}

            <div className="space-y-3 rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Schneller Tages-Check-in ohne Ablenkung</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Flame className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
                <span>30-Tage-Verlauf, Streaks und Erfolgsquote</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                <span>Sicherer Zugang ausschließlich über dein Google-Konto</span>
              </div>
            </div>

            <Button asChild size="lg" className="w-full gap-3 font-semibold">
              <a href="/api/auth/google">
                <GoogleMark />
                Mit Google anmelden
              </a>
            </Button>

            <p className="text-center text-xs text-muted-foreground">
              <Link to="/privacy" className="underline underline-offset-2 hover:text-foreground">
                Datenschutzhinweise
              </Link>
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
