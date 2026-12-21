/**
 * Resolve a public or asset path against Vite's configured base URL.
 * Works identically on root (/), AI Studio preview, GitHub Pages subpaths
 * (e.g. /sunny-paws-math/), relative ./ builds, and Node unit tests.
 */
export function resolveAppUrl(rawPath: string): string {
  const clean = rawPath.replace(/^\/+/, '');
  const metaEnv = (import.meta as unknown as { env?: { BASE_URL?: string } }).env;
  const base = metaEnv?.BASE_URL ?? '/';
  if (base === './' || base === '.') {
    return `./${clean}`;
  }
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${clean}`;
}
