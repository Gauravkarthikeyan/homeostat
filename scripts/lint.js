import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
let bad = 0;
for (const f of ['api', 'public', 'controller', 'scripts', 'test'].flatMap(walk).filter((f) => f.endsWith('.js'))) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); } catch (e) { bad++; console.error(f, e.stderr.toString()); }
}
if (bad) process.exit(1);
console.log('syntax ok');
