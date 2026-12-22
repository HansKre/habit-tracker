import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { build as viteBuild, defineConfig, type Plugin } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientOutDir = path.resolve(__dirname, 'dist/client');

async function collectPrecacheFiles(dir: string, baseDir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectPrecacheFiles(fullPath, baseDir)));
      continue;
    }

    const relPosix = '/' + path.relative(baseDir, fullPath).split(path.sep).join('/');
    if (
      relPosix === '/sw.js' ||
      relPosix === '/_headers' ||
      relPosix.endsWith('.map')
    ) {
      continue;
    }

    if (
      relPosix === '/index.html' ||
      relPosix === '/manifest.webmanifest' ||
      relPosix === '/favicon.svg' ||
      relPosix === '/theme-init.js' ||
      relPosix.startsWith('/icons/') ||
      relPosix.startsWith('/assets/')
    ) {
      files.push(relPosix);
    }
  }

  return files.sort();
}

function habitTrackerPwaPlugin(): Plugin {
  return {
    name: 'habit-tracker-pwa',
    apply: 'build',
    async closeBundle() {
      const precacheUrls = await collectPrecacheFiles(clientOutDir, clientOutDir);
      const hash = crypto.createHash('sha256');
      for (const relPath of precacheUrls) {
        const diskPath = path.join(clientOutDir, relPath.slice(1));
        hash.update(relPath);
        hash.update(await fs.readFile(diskPath));
      }
      const staticCacheName = `ht-static-${hash.digest('hex').slice(0, 12)}`;

      await viteBuild({
        configFile: false,
        root: __dirname,
        publicDir: false,
        logLevel: 'warn',
        resolve: {
          alias: {
            '@shared': path.resolve(__dirname, 'src/shared'),
          },
        },
        define: {
          __STATIC_CACHE_NAME__: JSON.stringify(staticCacheName),
          __PRECACHE_URLS__: JSON.stringify(precacheUrls),
        },
        build: {
          outDir: clientOutDir,
          emptyOutDir: false,
          copyPublicDir: false,
          sourcemap: false,
          minify: true,
          rolldownOptions: {
            input: path.resolve(__dirname, 'src/sw/sw.ts'),
            output: {
              entryFileNames: 'sw.js',
              format: 'iife',
              codeSplitting: false,
            },
          },
        },
      });
    },
  };
}

export default defineConfig({
  root: path.resolve(__dirname, 'src/client'),
  plugins: [react(), habitTrackerPwaPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src/client'),
      '@shared': path.resolve(__dirname, 'src/shared'),
    },
  },
  build: {
    outDir: path.resolve(__dirname, 'dist/client'),
    emptyOutDir: true,
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 30,
            },
            {
              name: 'tanstack',
              test: /node_modules[\\/]@tanstack[\\/]/,
              priority: 25,
            },
            {
              name: 'motion',
              test: /node_modules[\\/]framer-motion[\\/]/,
              priority: 20,
            },
            {
              name: 'ui-vendor',
              test: /node_modules[\\/](@radix-ui|lucide-react|sonner|class-variance-authority|clsx|tailwind-merge)[\\/]/,
              priority: 15,
            },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: false,
      },
    },
  },
});
