import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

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
            fs.writeFileSync(
              outManifest,
              JSON.stringify(
                {
                  generatedAt: new Date().toISOString(),
                  savedIds,
                  totalCount: savedIds.length,
                  totalBytes,
                },
                null,
                2
              ) + '\n'
            );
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
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'audio/voices/manifest.json',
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
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg,webp,mp3,json,woff,woff2}'],
          additionalManifestEntries: fs.existsSync(
            path.resolve(__dirname, 'src/assets/images')
          )
            ? fs
                .readdirSync(path.resolve(__dirname, 'src/assets/images'))
                .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
                .map((f) => ({url: `src/assets/images/${f}`, revision: '1'}))
            : [],
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          navigateFallback: 'index.html',
          navigateFallbackDenylist: [/^\/api\//],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {statuses: [0, 200]},
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {statuses: [0, 200]},
              },
            },
            {
              urlPattern: /\/audio\/voices\/.*\.mp3$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'sunny-paws-voices-cache',
                expiration: {
                  maxEntries: 80,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {statuses: [0, 200]},
              },
            },
            {
              urlPattern: /\/mediapipe\/.*\.(wasm|tflite|js)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'sunny-paws-selfie-ml-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {statuses: [0, 200]},
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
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
