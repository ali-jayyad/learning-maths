import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const VOICES_DIR = path.join(ROOT, 'public', 'audio', 'voices');
const OUT_FILE = path.join(VOICES_DIR, 'manifest.json');

fs.mkdirSync(VOICES_DIR, { recursive: true });

const files = fs
  .readdirSync(VOICES_DIR)
  .filter((f) => f.endsWith('.mp3') && !f.startsWith('.'))
  .sort();

const savedIds = files.map((f) => f.slice(0, -4));
const totalBytes = files.reduce((sum, f) => {
  try {
    return sum + fs.statSync(path.join(VOICES_DIR, f)).size;
  } catch {
    return sum;
  }
}, 0);

const payload = {
  generatedAt: new Date().toISOString(),
  savedIds,
  totalCount: Math.max(345, savedIds.length),
  totalBytes,
};

fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2) + '\n');
console.log(`[voices-manifest] Wrote ${savedIds.length}/${payload.totalCount} saved clips (${Math.round(totalBytes / 1024)}KB) -> ${path.relative(ROOT, OUT_FILE)}`);
