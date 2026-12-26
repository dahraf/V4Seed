// What the tasks for locks and single keys share: showing the result, and trying the typed password and the guesses.
import * as core from '../core.js';
import { breathe, el, error, span, value } from './elements.js';
import { $, app, num, t } from './state.js';
import { finish, progress } from './work.js';

export const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
export const wifName = (compressed) => (compressed ? 'WIF' : `WIF (${t('uncompressed')})`);
export const wifVersion = (net) => net.v?.[2] ?? 128;
export const percent = (mine) => (p) => { if (app.run === mine) progress(t('busyTool', num(Math.round(p * 100))), p, 1); };
export const show = (...groups) => finish({ draw: () => [el('h2', {}, t('result')), el('dl', {}, ...groups.flatMap((g) => g())), el('p', { className: 'warn' }, t('keyWarn'))] });

// The typed password first, then the guesses, one after the other: these locks are slow on purpose.
export async function guess(mine, open) {
  const plan = $('tries').value.trim() ? core.passwordPlan($('tries').value, $('tries-mix').checked) : { total: 0, guesses: () => [] };
  if (!plan) { error('tries', t('mixMany', num(core.MAX_PIECES))); return null; }
  const first = $('password').value;
  if (!first && !plan.total) { error('password', t('passwordErr')); return null; }
  const total = plan.total + (first ? 1 : 0);
  const began = Date.now();
  let done = 0;
  const say = (p) => {
    if (app.run !== mine) throw new Error('stopped');
    if (total === 1) return percent(mine)(p);
    progress(t('busyTries', num(done + 1), num(total), done ? span(((Date.now() - began) / (done + p)) * (total - done - p)) : ''), done + p, total);
  };
  for (const word of (function* () { if (first) yield first; yield* plan.guesses(); })()) {
    say(0);
    await breathe();
    try { const box = await open(word, say); return app.run === mine ? { ...box, ...(total > 1 && { word }) } : null; } catch (e) {
      if (app.run !== mine) return null;
      if (e.message === 'format' || e.message === 'part') throw e;
      if (e.message !== 'password') throw e;
    }
    done++;
  }
  error(total > 1 ? 'tries' : 'password', total > 1 ? t('triesNone', num(total)) : t('wrongPassword'));
  return null;
}
export const right = (x) => (x.word === undefined ? [] : value(t('rightPassword'), x.word, { secret: true, qr: false }));
