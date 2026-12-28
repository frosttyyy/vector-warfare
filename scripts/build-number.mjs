// Raises the build number in js/core/version.js by one. Pass a version to set that too: npm run build-number -- 2.7.0
import { readFileSync, writeFileSync } from 'node:fs';
const file = new URL('../js/core/version.js', import.meta.url), next = process.argv[2];
if (next && !/^\d+\.\d+\.\d+$/.test(next)) throw new Error('The version must look like 2.7.0');
let text = readFileSync(file, 'utf8');
if (next) text = text.replace(/LL\.VERSION = '[^']*'/, `LL.VERSION = '${next}'`);
text = text.replace(/LL\.BUILD = (\d+)/, (m, n) => `LL.BUILD = ${+n + 1}`);
writeFileSync(file, text);
console.log(text.match(/VERSION = '([^']*)'/)[1] + '.' + text.match(/BUILD = (\d+)/)[1]);
