// Usage: bun art/line/tries.js -> writes art/line/tries.json: what comes out when word 7 of the public sample is missing. Computed by the tool's own code.
import { phraseToSeed, checkPhrase, LANGUAGES } from '../../src/phrase.js';
import { treeFromSeed, rowAt } from '../../src/engine.js';
import * as C from '../../src/core.js';
import STORY from '../../src/story.js';
const n = C.findNetwork('BTC Bitcoin'), net = STORY.nets[0], out = [];
for (const w of LANGUAGES.english.words) { const p = STORY.words.with(6, w).join(' '); if (checkPhrase(p).ok) out.push([w, rowAt(treeFromSeed(phraseToSeed(p, '')), n, 'segwit', net.path).address]); }
const hit = out.findIndex((x) => x[1] === net.a); if (out[hit]?.[0] !== STORY.words[6]) throw 'not found';
const show = Array.from({ length: 11 }, (_, i) => out[Math.floor(i * hit / 11)]); // spread over the way to the right one
await Bun.write(`${import.meta.dir}/tries.json`, `${JSON.stringify({ valid: out.length, hit: hit + 1, show: [...show, out[hit]] }, null, 1)}\n`); console.log(out.length, hit + 1, show);
