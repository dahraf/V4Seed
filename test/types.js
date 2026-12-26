// Checks the types of src/ with TypeScript: `bun test/types.js`. Changes no file, and the page never sees it.
// tsconfig.check.json looks at everything loosely, tsconfig.core.json at the TypeScript files of the core strictly.
// TypeScript is not part of the project. bunx downloads this exact version from npm the first time, for the check only.
import { spawnSync } from 'node:child_process';

const VERSION = '7.1.2';
const errors = new Set(); // the core is looked at twice
for (const config of ['tsconfig.check.json', 'tsconfig.core.json']) {
  const run = spawnSync(process.execPath, ['x', '-p', `typescript@${VERSION}`, 'tsc', '-p', config, '--pretty', 'false'], { cwd: `${import.meta.dir}/..`, encoding: 'utf8' });
  const found = (run.stdout ?? '').split(/\n(?=\S)/).filter((x) => /error TS\d+/.test(x));
  // The libraries in vendor/ stay as their makers wrote them, so notes about them are left out.
  for (const x of found) if (!x.startsWith('vendor/')) errors.add(x.trimEnd());
  // It must have really run: without a finding, only a clean end counts.
  if (run.error || (run.status !== 0 && !found.length)) {
    console.error(run.error ?? `${run.stdout}${run.stderr}`);
    console.error('The type check did not run.');
    process.exit(1);
  }
}
for (const x of errors) console.error(x);
console.log(errors.size ? `${errors.size} type errors` : 'Types: no error in src/');
process.exit(errors.size ? 1 : 0);
