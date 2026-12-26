// The fields of the tasks: network, form, path, length, languages, and how strong a password is.
import * as core from '../core.js';
import { sign } from '../draw.js';
import { WALLET_SIGNS } from './address.js';
import { choices, el, error, logo, options, pathParts } from './elements.js';
import { network } from './networks.js';
import { parts } from './page.js';
import { drawShares } from './shares.js';
import { $, app, num, t } from './state.js';

// Old wallets may harden the last step. The standard paths and ed25519 leave no choice.
export const mayHarden = (net, preset) => !core.isEd25519(net) && !core.needsWords(net) && !['standard', 'ledgerLive'].includes(preset.id);

export function drawOptions() {
  const net = network();
  $('network').replaceChildren(logo(net), el('span', {}, el('b', {}, `${net.name} (${net.ticker})`), el('small', {}, t(net.published ? 'netPublished' : net.sourced ? 'netSourced' : 'netCompared'))), el('i', {}, t('change1')));
  const forms = core.formsOf(net);
  // The usual form of today's wallets comes first.
  const usual = forms.includes('segwit') && ['BTC', 'LTC'].includes(net.ticker) ? ['segwit', ...forms.filter((f) => f !== 'segwit')] : forms;
  options($('form'), usual.map((f) => [f, f]));
  $('form-box').hidden = usual.length < 2 || !['keys', 'key'].includes(app.view);
  choices('form', usual.map((f) => [f, t('forms')[f], t('formNotes')[f]]), 4);

  drawShares();
  const presets = core.pathPresets(net, $('form').value);
  const show = (p) => core.fillPath(p.template, core.parseNumber($('account').value) || 0, $('chain').value || 0, core.parseNumber($('start').value) || 0);
  options($('place'), presets.map((p) => [p.id, p.id]));
  choices('place', presets.map((p) => [p.id, t('places')[p.kind], t('placeNotes')[p.kind], p.template && show(p), WALLET_SIGNS[p.kind]]), 2);
  const preset = presets.find((p) => p.id === $('place').value);
  const base = core.normalizePath($('base').value);
  const now = preset.id === 'custom' ? (core.isValidPath(base) ? base + '/0' : '') : show(preset) + (mayHarden(net, preset) && $('hardened').checked ? "'" : '');
  $('place-parts').replaceChildren(...(!now || $('src-kind').value === 'xkey' ? [] : [pathParts(now)]));
  $('base-box').hidden = preset.id !== 'custom';
  $('acc-box').hidden = !preset.template.includes('A');
  $('chain-box').hidden = !preset.template.includes('C');
  $('hardened-box').hidden = !mayHarden(net, preset);
  $('ltub-box').hidden = net.id !== 'LTC Litecoin';

  options($('cosig-form'), [['script', 'P2WSH'], ['wrappedScript', 'P2SH-P2WSH'], ['legacy', 'P2SH']]);
  const keys = $('cosigners').value.trim();
  // A descriptor or file says these itself, bare keys do not.
  $('cosig-parts').hidden = !keys || /\(|^\s*policy\s*:|^\{/im.test(keys);
  options($('cosig-need'), Array.from({ length: Math.max(2, Math.min(20, keys.split(/[\s,;]+/).length)) }, (_, i) => [i + 1, num(i + 1)]));
  if (!$('cosig-need').dataset.set) { $('cosig-need').value = '2'; $('cosig-need').dataset.set = 'yes'; }

  const method = document.querySelector('[name=method]:checked').value;
  $('by-entropy').hidden = method !== 'entropy';
  $('length-label').textContent = t(method === 'entropy' ? 'entWords' : 'length');
  const sizes = [12, 15, 18, 21, 24, 3, 6, 9].map((n) => [n, t('lengthOption', num(n), num((n * 32) / 3))]);
  options($('length'), method === 'entropy' ? [['raw', t('entRaw')], ...sizes.slice(0, 5)] : sizes);
  $('length-warn').textContent = Number($('length').value) < 12 ? t('shortWarn') : '';
  const languages = Object.entries(core.LANGUAGES).map(([id, l]) => [id, l.name]);
  options($('word-lang'), languages);
  options($('ent-type'), [['', t('entAuto')], ...Object.entries(t('entNames'))]);
  if (method === 'entropy') drawEntropy();

  const task = { lock: 'runLock', unlock: 'runUnlock', keystore: 'runVault', bip85: 'runChild', key: 'runKey', bep2: 'runBep2' }[parts().at(-1)] ?? 'runKey';
  $('run-tool').replaceChildren(sign({ runLock: 'lock', runUnlock: 'unlock', runVault: 'keystore', runChild: 'bip85', runBep2: 'pen' }[task] ?? 'key'), t(task));
  options($('child-kind'), Object.entries(t('childKinds')));
  choices('child-kind', Object.entries(t('childKinds')).map(([k, name]) => [k, name, t('childNotes')[k], '', [{ phrase: 'terms', hex: 'hash', password: 'lock' }[k] ?? 'key']]));
  options($('child-words'), [12, 15, 18, 21, 24].map((n) => [n, num(n)]));
  options($('child-lang'), languages);
  $('child-words-box').hidden = $('child-kind').value !== 'phrase';
  $('child-length-box').hidden = !['hex', 'password'].includes($('child-kind').value);
}

export const entropyNow = () => core.readEntropy($('entropy').value, $('ent-type').value || undefined, $('length').value, $('word-lang').value);
const guessTime = (bits, rate) => t('howLong', core.crackSeconds(bits, rate));
function drawEntropy() {
  const info = entropyNow();
  $('entropy-info').textContent = info.events ? t('entInfo', t('entNames')[info.type], num(info.events), num(info.bits)) : '';
  $('entropy-strength').textContent = info.events ? t('entStrength', guessTime(core.entropyStrength(info.seen, info.bits), core.RATE.PHRASE)) : '';
  error('entropy', [info.events && info.weak ? t('entWeak') : '', info.ignored ? t('entIgnored') : ''].filter(Boolean).join(' '));
}
// A rough, deliberately low estimate of how long guessing a chosen password would take, shown where the visitor types one.
export function drawStrength() {
  const pass = $('pass').value;
  $('pass-strength').textContent = pass ? t('passStrength', guessTime(core.passwordStrength(pass), core.RATE.PHRASE)) : '';
  const lock = $('password').value;
  $('lock-strength').textContent = lock && parts().at(-1) === 'lock' ? t('lockStrength', guessTime(core.passwordStrength(lock), core.RATE.LOCK)) : '';
}
