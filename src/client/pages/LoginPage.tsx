import { Link } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { GoogleSignInButton } from '@/components/login/GoogleSignInButton';
import { LoginErrorAlert } from '@/components/login/LoginErrorAlert';
import { LoginFeatureList } from '@/components/login/LoginFeatureList';
import { LoginHero } from '@/components/login/LoginHero';
import { Card, CardContent } from '@/components/ui/card';
import { getLoginErrorMessage } from '@/lib/login-errors';

export function LoginPage() {
  const errorCode = new URLSearchParams(window.location.search).get('error');
  const errorMessage = errorCode ? getLoginErrorMessage(errorCode) : null;

  return (
    <div
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-12"
      data-testid="login-page"
    >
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
          <CardContent className="space-y-6 p-7 sm:p-8" data-testid="login-card">
            <LoginHero />
            {errorMessage ? <LoginErrorAlert message={errorMessage} /> : null}
            <LoginFeatureList />
            <GoogleSignInButton />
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
