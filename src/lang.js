// The languages of the pages. The place in this list is the place of the text in every list of text.js and help-text.js.
// `flag`: the picture in the menu of languages, a name in BRAND_LOGOS. `num`: how numbers are written. `date`: how dates are written. `draft`: shown until a native speaker has read the translation, with a link to the English page.
export const LANGS = [
  { id: 'fa', dir: 'rtl', name: 'فارسی', flag: 'flag-fa', num: 'fa', date: 'fa-IR', comma: '،' },
  { id: 'en', dir: 'ltr', name: 'English', flag: 'flag-gb', num: 'en', date: 'en-GB', comma: ',' },
  { id: 'ar', dir: 'rtl', name: 'العربية', flag: 'flag-ae', num: 'en', date: 'ar-u-nu-latn', comma: '،', draft: ['لم يراجع هذه الترجمة بعدُ متحدث أصلي بالعربية. إن بدا لك أي تحذير غير واضح فاقرأ', 'النسخة الإنجليزية'] },
  { id: 'pt', dir: 'ltr', name: 'Português', flag: 'flag-br', num: 'pt-BR', date: 'pt-BR', comma: ',', draft: ['Esta tradução ainda não foi revisada por um falante nativo. Se algum aviso não estiver claro, leia a', 'versão em inglês'] },
  { id: 'es', dir: 'ltr', name: 'Español', flag: 'flag-es', num: 'es-ES', date: 'es-ES', comma: ',', draft: ['Ningún hablante nativo ha revisado aún esta traducción. Si algún aviso no te queda claro, lee la', 'versión en inglés'] },
  { id: 'tr', dir: 'ltr', name: 'Türkçe', flag: 'flag-tr', num: 'tr-TR', date: 'tr-TR', comma: ',', draft: ['Bu çeviriyi henüz ana dili Türkçe olan biri okumadı. Bir uyarı açık değilse şunu okuyun:', 'İngilizce sürüm'] },
  { id: 'ru', dir: 'ltr', name: 'Русский', flag: 'flag-ru', num: 'ru-RU', date: 'ru-RU', comma: ',', draft: ['Этот перевод ещё не проверил носитель языка. Если какое-то предупреждение непонятно, прочтите', 'английскую версию'] },
];
export const at = (id) => Math.max(0, LANGS.findIndex((l) => l.id === id));
// In the menus English stands first.
export const IN_MENU = [LANGS[1], LANGS[0], ...LANGS.slice(2)];
// The language named in the address of a page (#find,fa). Without one the first language of the browser that we have, else English.
/** @type {(words: string[], browser?: readonly string[]) => string} */
export const langIn = (words, browser = []) => LANGS.find((l) => words.includes(l.id))?.id ?? browser.map((x) => x.toLowerCase().split('-')[0]).find((x) => LANGS.some((l) => l.id === x)) ?? 'en';
// The file of a page of the website in a language: help.html (Persian), help-en.html, and fa.html, en.html for the home page. index.html is the English one that first asks the browser.
export const siteFile = (name, i) => (name === 'index' ? `${LANGS[i].id}.html` : `${name}${i ? `-${LANGS[i].id}` : ''}.html`);
// The address of one of our pages with the chosen theme: after the # where a page draws itself, after a ? on the others.
export const themed = (href, theme) => {
  const [path, hash = ''] = href.split('#'), file = path.split('?')[0], own = hash.split(',').filter((x) => x && x !== 'light' && x !== 'dark').join();
  if (/(^|\/)(v4seed|bep2|check|donate|app)\.html$/.test(file)) return `${file}#${[own, theme].filter(Boolean).join()}`;
  return file + (theme && `?${theme}`) + (own && `#${own}`);
};
// Adds the translations of ./lang/ to lists that hold Persian and English.
export const withMore = (base, ...more) => Object.fromEntries(Object.entries(base).map(([k, pair]) => [k, [...pair, ...more.map((m) => m[k])]]));
