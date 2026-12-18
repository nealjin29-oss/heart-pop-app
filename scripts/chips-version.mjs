import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';

const __dir = dirname(fileURLToPath(import.meta.url));
const file = join(__dir, '..', 'public', 'chips.html');
const html = readFileSync(file, 'utf8');
const ts = Date.now().toString();
const updated = html.replace(/data-build="[^"]*"/, `data-build="${ts}"`);
writeFileSync(file, updated);
console.log(`[chips-version] build=${ts}`);
