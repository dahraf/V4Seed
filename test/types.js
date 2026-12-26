// Checks the types of the JavaScript in src/ with TypeScript: `bun test/types.js`. Changes no file, and the page never sees it.
// TypeScript is not part of the project. bunx downloads this exact version from npm the first time, for the check only.
import { spawnSync } from 'node:child_process';

const VERSION = '7.1.2';
const run = spawnSync(process.execPath, ['x', '-p', `typescript@${VERSION}`, 'tsc', '-p', 'tsconfig.check.json', '--pretty', 'false'], { cwd: `${import.meta.dir}/..`, encoding: 'utf8' });
const found = (run.stdout ?? '').split(/\n(?=\S)/).filter((x) => /error TS\d+/.test(x));
// The libraries in vendor/ stay as their makers wrote them, so notes about them are left out.
const own = found.filter((x) => !x.startsWith('vendor/'));
for (const x of own) console.error(x.trimEnd());
// It must have really run: without a finding, only a clean end counts.
if (run.error || (run.status !== 0 && !found.length)) {
  console.error(run.error ?? `${run.stdout}${run.stderr}`);
  console.error('The type check did not run.');
  process.exit(1);
}
console.log(own.length ? `${own.length} type errors` : 'Types: no error in src/');
process.exit(own.length ? 1 : 0);
