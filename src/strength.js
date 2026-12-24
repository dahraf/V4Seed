// Rough estimates of how long guessing would take. On purpose they are low rather than high.

// The time for a list of guesses: half of 2 ** bits on average.
export const crackSeconds = (bits, rate) => 2 ** (bits - 1) / rate;
// Assumed guesses a second of a well-equipped attacker. PHRASE: phrases or passphrases (2048 rounds of PBKDF2 each). LOCK: BIP38 (scrypt).
export const RATE = Object.freeze({ PHRASE: 1e10, LOCK: 1e5 });

const per = (list) => { // bits of each symbol, by how often it appears
  const count = new Map();
  for (const x of list) count.set(x, (count.get(x) ?? 0) + 1);
  let bits = 0;
  for (const n of count.values()) bits -= (n / list.length) * Math.log2(n / list.length);
  return bits;
};
// Length of the shortest beginning that, repeated, gives the whole list.
function period(list) {
  for (let p = 1; p <= list.length / 2; p++) if (list.every((x, i) => i < p || x === list[i - p])) return p;
  return list.length;
}
const stairs = (list, step) => list.length > 2 && list.every((x, i) => !i || x.charCodeAt(0) - list[i - 1].charCodeAt(0) === step);

// events: what was thrown, one symbol each. bits: what they are worth if the throws were fair.
export function entropyStrength(events, bits) {
  if (!events.length) return 0;
  const p = period(events);
  if (stairs(events, 0) || stairs(events, 1) || stairs(events, -1)) return Math.min(bits, 5);
  // A short list of fair throws looks uneven too, so a little is added before the comparison.
  return Math.min(bits, (bits * p) / events.length, (per(events) + (new Set(events).size - 1) / (2 * events.length * Math.LN2)) * events.length + 2);
}

// A password is cut into runs of letters, digits and other signs. A run of letters counts as a word from a list, whatever it is, unless it cannot be one.
export function passwordStrength(text) {
  const chars = [...text];
  if (!chars.length) return 0;
  const p = period(chars);
  if (p < chars.length) return passwordStrength(chars.slice(0, p).join('')) + Math.log2(chars.length / p + 1);
  let bits = 0;
  // Runs: digits, letters as in "word", "Word" or "WORD", letters without capitals, other signs.
  for (const [run] of text.matchAll(/\p{N}+|\p{Lu}+(?!\p{Ll})|\p{Lu}?\p{Ll}+|[\p{L}\p{M}]+|[^\p{L}\p{M}\p{N}]+/gu)) {
    const list = [...run];
    const low = list.map((c) => c.toLowerCase());
    if (list.length > 2 && (stairs(low, 0) || stairs(low, 1) || stairs(low, -1))) bits += 6;
    else if (/^\p{N}/u.test(run)) bits += /^(1[34]|19|20)\d\d$/.test(run.replace(/[۰-۹٠-٩]/g, (d) => d.charCodeAt(0) & 15)) ? 7 : list.length * Math.log2(10);
    else if (/^[\p{L}\p{M}]/u.test(run)) {
      const word = !/^[a-z]+$/i.test(run) || (/[aeiouy]/i.test(run) && !/[^aeiouy]{5}/i.test(run));
      bits += Math.min(list.length * Math.log2(26), word ? 16 * Math.ceil(list.length / 12) : Infinity) + 1;
    } else bits += Math.min(list.length, new Set(list).size + 1) * 5;
  }
  return bits;
}
