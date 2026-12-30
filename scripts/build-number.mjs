// Raises the build number in js/core/version.js by one and gives the build a new test mode code: its hash goes into version.js, the code itself
// only into .test-code, which git ignores. Never commit, publish or log the code anywhere public.
// Pass a version to set that too: npm run build-number -- 2.7.0
import { createHash, randomInt } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const file = new URL('../js/core/version.js', import.meta.url), next = process.argv[2];
if (next && !/^\d+\.\d+\.\d+$/.test(next)) throw new Error('The version must look like 2.7.0');
let text = readFileSync(file, 'utf8');
if (next) text = text.replace(/LL\.VERSION = '[^']*'/, `LL.VERSION = '${next}'`);
text = text.replace(/LL\.BUILD = (\d+)/, (m, n) => `LL.BUILD = ${+n + 1}`);
const full = text.match(/VERSION = '([^']*)'/)[1] + '.' + text.match(/BUILD = (\d+)/)[1];
const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', code = Array.from({ length: 16 }, () => letters[randomInt(letters.length)]).join('');
text = text.replace(/LL\.TEST_LOCK = '[^']*'/, `LL.TEST_LOCK = '${createHash('sha256').update(full + '|' + code).digest('hex')}'`);
writeFileSync(file, text);
writeFileSync(new URL('../.test-code', import.meta.url), `${full} ${code.match(/.{4}/g).join('-')}\n`);
console.log(full);
