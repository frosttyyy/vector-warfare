// Copies the game (index.html, js/, css/) into app-dist/, the folder the desktop build embeds.
// Nothing is transformed: the desktop app runs the same files the browser does.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'app-dist');
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const entry of ['index.html', 'js', 'css']) cpSync(join(root, entry), join(out, entry), { recursive: true });
console.log('Staged the game into app-dist/');
