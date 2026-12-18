import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { Toaster } from '@/components/ui/sonner';
import { PwaProvider } from '@/lib/pwa';
import { queryClient } from '@/lib/queries';
import { ThemeProvider } from '@/lib/theme';
import { router } from '@/router';
import '@/styles/globals.css';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root-Element #root wurde nicht gefunden.');
}

createRoot(rootEl).render(
  <StrictMode>
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <PwaProvider>
          <RouterProvider router={router} />
          <Toaster />
        </PwaProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>,
);
