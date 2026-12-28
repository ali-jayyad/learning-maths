import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

function getArtworkManifestEntries(): Array<{url: string; revision: string}> {
  const imagesDir = path.resolve(__dirname, 'src/assets/images');
  if (!fs.existsSync(imagesDir)) return [];
  return fs
    .readdirSync(imagesDir)
    .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
    .sort()
    .map((f) => {
      const hash = crypto
        .createHash('md5')
        .update(fs.readFileSync(path.join(imagesDir, f)))
        .digest('hex')
        .slice(0, 12);
      return {url: `src/assets/images/${f}`, revision: hash};
    });
}

export default defineConfig(() => {
  const basePath = process.env.VITE_BASE_PATH || './';
  return {
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds and GitHub Pages. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        buildStart(): void {
          // Ensure static voice manifest stays in sync before build
          const voicesDir = path.resolve(__dirname, 'public', 'audio', 'voices');
          const outManifest = path.join(voicesDir, 'manifest.json');
          if (fs.existsSync(voicesDir)) {
            const files = fs
              .readdirSync(voicesDir)
              .filter((f) => f.endsWith('.mp3') && !f.startsWith('.'))
              .sort();
            const savedIds = files.map((f) => f.slice(0, -4));
            const totalBytes = files.reduce((sum, f) => {
              try {
                return sum + fs.statSync(path.join(voicesDir, f)).size;
              } catch {
                return sum;
              }
            }, 0);
            const totalCount = Math.max(371, savedIds.length);
            let shouldWrite = true;
            if (fs.existsSync(outManifest)) {
              try {
                const prev = JSON.parse(fs.readFileSync(outManifest, 'utf8')) as {
                  savedIds?: string[];
                  totalCount?: number;
                  totalBytes?: number;
                };
                if (
                  prev.totalCount === totalCount &&
                  prev.totalBytes === totalBytes &&
                  Array.isArray(prev.savedIds) &&
                  prev.savedIds.length === savedIds.length &&
                  prev.savedIds.every((id, idx) => id === savedIds[idx])
                ) {
                  shouldWrite = false;
                }
              } catch {
                shouldWrite = true;
              }
            }
            if (shouldWrite) {
              fs.writeFileSync(
                outManifest,
                JSON.stringify(
                  {
                    generatedAt: new Date().toISOString(),
                    savedIds,
                    totalCount,
                    totalBytes,
                  },
                  null,
                  2
                ) + '\n'
              );
            }
          }
        },
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: './',
          name: 'Sunny Paws Math',
          short_name: 'SunnyPaws',
          description:
            'Playful offline-ready early math games for kids with cute animal friends, voice guides, stickers, and Boy & Girl themes.',
          theme_color: '#FBBF24',
          background_color: '#E6F4FF',
          display: 'standalone',
          start_url: './',
          scope: './',
          icons: [
            {
              src: './pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        injectManifest: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,mp3,json,webmanifest,woff,woff2}'],
          globIgnores: ['**/node_modules/**/*', 'sw.js', 'workbox-*.js', 'src/assets/**/*', 'mediapipe/**/*'],
          additionalManifestEntries: getArtworkManifestEntries(),
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        },
        devOptions: {
          enabled: true,
          type: 'module',
          navigateFallback: 'index.html',
        },
      }),
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: [
        'react',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'react-dom',
        'react-dom/client',
        'react-dom/server',
        'lucide-react',
        '@mediapipe/tasks-vision',
        'workbox-window',
        'workbox-core',
        'workbox-precaching',
        'workbox-range-requests',
        'workbox-routing',
      ],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
