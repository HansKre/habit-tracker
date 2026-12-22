import { Button } from '@/components/ui/button';
import { GoogleMark } from './GoogleMark';

export function GoogleSignInButton() {
  return (
    <Button
      asChild
      size="lg"
      className="w-full gap-3 font-semibold"
      data-testid="google-sign-in-button"
    >
      <a href="/api/auth/google">
        <GoogleMark />
        Mit Google anmelden
      </a>
    </Button>
  );
}
