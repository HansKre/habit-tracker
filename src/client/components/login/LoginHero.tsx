import { motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';

export function LoginHero() {
  return (
    <div className="space-y-3 text-center" data-testid="login-hero">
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
        Baue nachhaltige Tagesroutinen auf, hake deine Fortschritte mit einem Klick ab und behalte
        deine Streaks klar im Blick.
      </p>
    </div>
  );
}
