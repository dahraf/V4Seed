// The languages of the pages. The place in this list is the place of the text in every list of text.js and help-text.js.
// `flag`: the picture in the menu of languages, a name in BRAND_LOGOS. `num`: how numbers are written. `date`: how dates are written. `draft`: shown until a native speaker has read the translation, with a link to the English page.
export const LANGS = [
  { id: 'fa', dir: 'rtl', name: 'فارسی', flag: 'flag-fa', num: 'fa', date: 'fa-IR', comma: '،' },
  { id: 'en', dir: 'ltr', name: 'English', flag: 'flag-gb', num: 'en', date: 'en-GB', comma: ',' },
  { id: 'ar', dir: 'rtl', name: 'العربية', flag: 'flag-ae', num: 'en', date: 'ar-u-nu-latn', comma: '،', draft: ['لم يراجع هذه الترجمة بعدُ متحدث أصلي بالعربية. إن بدا لك أي تحذير غير واضح فاقرأ', 'النسخة الإنجليزية'] },
  { id: 'pt', dir: 'ltr', name: 'Português', flag: 'flag-br', num: 'pt-BR', date: 'pt-BR', comma: ',', draft: ['Esta tradução ainda não foi revisada por um falante nativo. Se algum aviso não estiver claro, leia a', 'versão em inglês'] },
];
export const at = (id) => Math.max(0, LANGS.findIndex((l) => l.id === id));
// The language named in the address of a page (#find,en). Persian without one.
export const langIn = (words) => LANGS.find((l) => words.includes(l.id))?.id ?? 'fa';
// The file of a page of the website in a language: help.html, help-en.html, and index.html, en.html for the home page.
export const siteFile = (name, i) => (name === 'index' ? `${i ? LANGS[i].id : 'index'}.html` : `${name}${i ? `-${LANGS[i].id}` : ''}.html`);
// Adds the translations of ./lang/ to lists that hold Persian and English.
export const withMore = (base, ...more) => Object.fromEntries(Object.entries(base).map(([k, pair]) => [k, [...pair, ...more.map((m) => m[k])]]));
