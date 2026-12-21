'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);
const siteTitle = 'Wormie & Friends Adventures';
// Only the build's validated XHTML snippets should be treated as markup.
const html = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;');
const art = (book, name) => `books/${book.id}/${name}.webp`;
const findBook = id => library.find(book => book.id === id);
const icons = {
  home: '<path d="m3 10 9-7.5 9 7.5v9a2 2 0 0 1-2 2h-4.5v-7h-5v7H5a2 2 0 0 1-2-2z"/>',
  books: '<rect x="2" y="4" width="4" height="16" rx="1"/><rect x="6" y="3" width="5" height="17" rx="1"/><path d="M3 8h2m2 8h3m2-10 4.5-1.5L22 19l-4.5 1.5zM14 10l4-1.4"/>',
  book: '<path d="M12 6C9 4 6 3.5 2 4.5v15c4-1 7-.5 10 1.5 3-2 6-2.5 10-1.5v-15C18 3.5 15 4 12 6Zm0 0v15"/>',
  heart: '<path d="M20.4 5.5A5.8 5.8 0 0 0 12 6a5.8 5.8 0 0 0-8.4-.5C.1 9 2.3 14.2 12 21 21.7 14.2 23.9 9 20.4 5.5Z"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 12h18"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  eink: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8m-8 4h5"/>',
  moon: '<path d="M20.8 15A9.3 9.3 0 1 1 9 3.2 8 8 0 0 0 20.8 15Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M4.9 4.9l1.5 1.5M2 12h2m.9 7.1 1.5-1.5M12 20v2m5.6-4.4 1.5 1.5M20 12h2m-4.4-5.6 1.5-1.5"/>',
  right: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  left: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  grid: '<g fill="currentColor" stroke="none"><rect x="2" y="2" width="8.5" height="8.5" rx="2"/><rect x="13.5" y="2" width="8.5" height="8.5" rx="2"/><rect x="2" y="13.5" width="8.5" height="8.5" rx="2"/><rect x="13.5" y="13.5" width="8.5" height="8.5" rx="2"/></g>',
  list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3" stroke-width="2.6"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7v5l3 2"/>',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.3"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  audio: '<path d="M11 4 5.5 9H2v6h3.5l5.5 5ZM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
  shrink: '<path d="M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4"/>',
  check: '<path d="m4 12 5 5L20 6"/>'
};
function icon(name) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}

const translations = {
  home: ['Home', 'ပင်မ'],
  shelf: ['Bookshelf', 'စာအုပ်စင်'],
  storyGuides: ['Explore the stories', 'ပုံပြင်များအကြောင်း'],
  storyDetails: ['Story details', 'ပုံပြင်အကြောင်း'],
  shelfBack: ['Show books on the left', 'ဘယ်ဘက်က စာအုပ်တွေကို ပြပါ'],
  shelfForward: ['Show books on the right', 'ညာဘက်က စာအုပ်တွေကို ပြပါ'],
  shelfSlide: ['Slide the shelf to browse. Tap a book to open it.', 'စင်ပေါ်က စာအုပ်တွေကို ဘယ်ညာရွှေ့ကြည့်ပါ။ ဖွင့်ချင်တဲ့အုပ်ကို နှိပ်ပါ။'],
  shelfPull: ['Pull a book off the shelf or tap to read.', 'စာအုပ်ကို ဆွဲထုတ်ပါ၊ ဒါမှမဟုတ် နှိပ်ပြီး ဖတ်ပါ။'],
  favorites: ['Favorites', 'အကြိုက်ဆုံး'],
  welcome: ['Little stories about friendship, kindness, and the magic of reading.', 'ခင်မင်မှုနဲ့ ကြင်နာမှုအကြောင်း ပုံပြင်လေးတွေကို Wormie နဲ့အတူ ဖတ်ကြမယ်။'],
  start: ['Start Reading', 'စဖတ်မယ်'],
  resume: ['Continue Reading', 'ဆက်ဖတ်မယ်'],
  again: ['Read Again', 'ပြန်ဖတ်မယ်'],
  stories: ['Our Storybooks', 'ပုံပြင်စာအုပ်များ'],
  saved: ['My Favorites', 'အကြိုက်ဆုံးစာအုပ်များ'],
  search: ['Search books', 'စာအုပ်ရှာမယ်'],
  placeholder: ['Search by title, character or story…', 'ခေါင်းစဉ်၊ ဇာတ်ကောင်၊ ဇာတ်လမ်း ရှာမယ်…'],
  noMatches: ['No stories found. Try a different word.', 'ပုံပြင်မတွေ့ပါ။ တခြားစကားလုံးနဲ့ ရှာကြည့်ပါ။'],
  language: ['Language', 'ဘာသာစကား'],
  light: ['Light mode', 'နေ့ဘက်ပုံစံ'],
  dark: ['Dark mode', 'ညဘက်ပုံစံ'],
  eink: ['E-ink mode', 'E-ink ဖတ်ရှုမှုပုံစံ'],
  grid: ['Bookshelf view', 'စာအုပ်စင်ပုံစံ'],
  list: ['List view', 'စာရင်းလိုက်ကြည့်မယ်'],
  preview: ['Preview', 'အမြည်း'],
  pages: ['pages', 'မျက်နှာ'],
  minute: ['min read', 'မိနစ်စာ'],
  page: ['Page', 'စာမျက်နှာ'],
  save: ['Add to favorites', 'အကြိုက်ဆုံးထဲ ထည့်မယ်'],
  remove: ['Remove from favorites', 'အကြိုက်ဆုံးထဲက ဖယ်မယ်'],
  noFavorites: ['No favorites yet', 'အကြိုက်ဆုံးစာအုပ် မရှိသေးပါ'],
  saveHint: ['Tap the heart on a book to keep it here.', 'စာအုပ်ပေါ်က နှလုံးပုံလေးကို နှိပ်ပြီး ဒီမှာ သိမ်းထားနိုင်ပါတယ်။'],
  browse: ['Browse books', 'စာအုပ်ရွေးမယ်'],
  read: ['Read Online', 'အွန်လိုင်းမှာဖတ်မယ်'],
  close: ['Close', 'ပိတ်မယ်'],
  about: ['About the series', 'ပုံပြင်တွဲအကြောင်း'],
  aboutBody: ['Wormie is a little bookworm who always wants one more story. Join him, Farshae the squirrel and Pip the mouse in these illustrated English stories for ages 3–7. Read together or use the speaker button to hear a page read aloud.', 'စာအုပ်ချစ်သူ Wormie၊ ရှဉ့်လေး Farshae နဲ့ ကြွက်လေး Pip တို့ရဲ့ စွန့်စားခန်းတွေပါ။ အသက် ၃ နှစ်ကနေ ၇ နှစ်အထိ ကလေးတွေအတွက် အင်္ဂလိပ်လို ရေးထားပါတယ်။ အတူဖတ်ပြနိုင်သလို အသံခလုတ်နှိပ်ပြီးလည်း နားထောင်နိုင်ပါတယ်။'],
  storage: ['Your favorites and reading progress are saved in this browser.', 'အကြိုက်ဆုံးစာအုပ်နဲ့ ဖတ်လက်စနေရာတွေကို ဒီဘရောက်ဇာမှာ သိမ်းထားပေးပါတယ်။'],
  back: ['Back to books', 'စာအုပ်စင်ကို ပြန်သွားမယ်'],
  listen: ['Read this page aloud', 'ဒီစာမျက်နှာကို ဖတ်ပြမယ်'],
  stop: ['Stop reading aloud', 'အသံရပ်မယ်'],
  loadingAudio: ['Loading audio…', 'အသံဖိုင် ဖွင့်နေပါတယ်…'],
  unsupportedAudio: ['This browser cannot play WebM audio.', 'ဒီဘရောက်ဇာမှာ WebM အသံဖိုင် ဖွင့်လို့မရပါ။'],
  unavailable: ['Couldn’t play the audio. Check your connection and tap again.', 'အသံဖွင့်လို့မရပါ။ အင်တာနက်ချိတ်ဆက်မှုကို စစ်ပြီး ထပ်နှိပ်ကြည့်ပါ။'],
  textSize: ['Text size', 'စာလုံးအရွယ်'],
  bigger: ['Larger text', 'စာလုံးချဲ့မယ်'],
  smaller: ['Smaller text', 'စာလုံးချုံ့မယ်'],
  full: ['Full screen', 'မျက်နှာပြင်အပြည့်'],
  exitFull: ['Exit full screen', 'မျက်နှာပြင်အပြည့်မှ ထွက်မယ်'],
  previous: ['Previous page', 'ရှေ့စာမျက်နှာ'],
  next: ['Next page', 'နောက်စာမျက်နှာ'],
  jump: ['Go to page', 'စာမျက်နှာရွေးမယ်'],
  contents: ['Contents', 'မာတိကာ'],
  cover: ['Cover', 'မျက်နှာဖုံး'],
  dedication: ['Dedication', 'အမှာစာ'],
  copyright: ['Copyright', 'မူပိုင်ခွင့်'],
  end: ['The End', 'ပြီးပါပြီ'],
  nextBook: ['Next book', 'နောက်တစ်အုပ်'],
  fromStart: ['From the beginning', 'အစမှ ပြန်ဖတ်မယ်'],
  replay: ['Replay pop-up', 'ရုပ်ကြွပုံ ထပ်ကြည့်မယ်'],
  finished: ['Finished', 'ဖတ်ပြီးပါပြီ']
};

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem('wormie.' + key)) ?? fallback; }
  catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem('wormie.' + key, JSON.stringify(value)); }
  catch { /* Keep the session usable with storage disabled. */ }
}
let lang = load('language', navigator.language.startsWith('my') ? 'my' : 'en');
let dark = load('dark', false);
let layout = load('layout', 'grid');
let favorites = new Set(load('favorites', []));
let progress = load('progress', {});
let activeShelf = 'home';
const t = key => translations[key][lang === 'my' ? 1 : 0];
const num = n => lang === 'my' ? String(n).replace(/\d/g, d => '၀၁၂၃၄၅၆၇၈၉'[d]) : String(n);
const bookNumber = book => lang === 'en' ? 'Book ' + Number(book.id) : 'အတွဲ ' + num(Number(book.id));
const atEnd = book => progress[book.id] === 'end';
const readingLink = book => `#read/${book.id}/${atEnd(book) ? 1 : progress[book.id] || 1}`;
const readingLabel = book => t(atEnd(book) ? 'again' : progress[book.id] ? 'resume' : 'start');

function label(button, text) {
  button.title = text;
  button.setAttribute('aria-label', text);
}
function colorMode() {
  document.documentElement.dataset.mode = dark ? 'dark' : 'light';
  $$('[data-theme]').forEach(button => {
    button.innerHTML = icon(dark ? 'sun' : 'moon');
    label(button, t(dark ? 'light' : 'dark'));
  });
}
function translate() {
  document.documentElement.lang = lang;
  $('#lang-code').textContent = lang === 'my' ? 'မြန်မာ' : 'EN';
  $$('[data-lang]').forEach(el => el.setAttribute('aria-pressed', el.dataset.lang === lang));
  $$('[data-text]').forEach(el => {
    el.textContent = t(el.dataset.text);
    if (el.dataset.icon) el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
  });
  $$('[data-story-guide]').forEach(card => {
    const {intro} = findBook(card.dataset.storyGuide);
    const summary = card.querySelector('.story-guide-intro');
    summary.textContent = intro[lang];
    summary.lang = intro[lang] === intro.en ? 'en' : lang;
  });
  $$('[data-label]').forEach(el => label(el, t(el.dataset.label)));
  $('#query').placeholder = t('placeholder');
  $('#query').setAttribute('aria-label', t('search'));
  colorMode();
}

function heartButton(book) {
  const liked = favorites.has(book.id);
  const text = `${t(liked ? 'remove' : 'save')} · ${html(book.title)}`;
  return `<button class="round heart" data-heart="${book.id}" aria-pressed="${liked}" title="${text}" aria-label="${text}">${icon('heart')}</button>`;
}
function badge(book) {
  return `<span class="badge">${bookNumber(book)}${book.preview ? ' · ' + t('preview') : ''}</span>`;
}
function downloads(book) {
  const label = lang === 'my' ? 'ဒေါင်းလုဒ်' : 'Download';
  return `<div class="downloads"><span>${label}</span>${['epub','azw3'].map(ext =>
    `<a download href="downloads/Wormie-${book.id}.${ext}" aria-label="${label} ${html(book.title)} (${ext.toUpperCase()})">${ext.toUpperCase()}</a>`
  ).join('')}</div>`;
}
function card(book) {
  const position = progress[book.id];
  const words = book.pages.reduce((sum,p) => sum + p.content.replace(/<[^>]+>/g, '').trim().split(/\s+/).length, 0);
  const time = Math.ceil(words / 90);
  const details = `#read/${book.id}/cover`;
  return `<article class="card">
    <a class="artwork" href="${details}" tabindex="-1" aria-hidden="true">
      <img src="${art(book,'shelf')}" alt="">${badge(book)}
    </a>
    ${heartButton(book)}
    <div class="card-body">
      <h3><a href="${details}" lang="en">${html(book.title)}</a></h3>
      <p class="meta">
        ${icon('book')}${num(book.pages.length)} ${t('pages')} <i></i>
        ${icon('clock')}${num(time)} ${t('minute')}
      </p>
      <p class="summary">${html(book.intro[lang])}</p>
      <div class="card-bottom">
        <a class="read-link" href="${readingLink(book)}">${position ? readingLabel(book) : t('read')}${icon('right')}</a>
        ${position ? `<small>${atEnd(book) ? icon('check') + t('finished') : t('page') + ' ' + num(position)}</small>` : ''}
      </div>
      ${downloads(book)}
    </div>
  </article>`;
}

function paintShelf() {
  const saved = activeShelf === 'favorites';
  const books = library.filter(book => !saved || favorites.has(book.id));
  const recent = findBook(progress.last);
  const current = recent && !atEnd(recent) ? recent : library.find(book => !atEnd(book)) || library[0];
  $('#start').href = readingLink(current);
  $('#start span').textContent = readingLabel(current);
  $('#home').hidden = saved;
  const guides = $('#story-guides');
  if (guides) guides.hidden = saved;
  $('#shelf-name').textContent = t(saved ? 'saved' : 'stories');
  $('#hint').hidden = layout !== 'grid' || !books.length;
  $('#collection').className = layout;
  $('#collection').innerHTML = books.map(layout === 'grid' ? spine : card).join('');
  updateShelfControls();
  $('.empty').hidden = !!books.length;
  $('.layout-switch').hidden = !books.length;
  $$('[data-layout]').forEach(el => el.setAttribute('aria-pressed', layout === el.dataset.layout));
  $$('#navigation a').forEach(a => {
    if (a.hash === '#' + activeShelf) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

function search() {
  const query = $('#query').value.trim().toLowerCase();
  const matches = library.filter(book =>
    [book.title, book.intro.en, book.intro.my, bookNumber(book), ...book.pages.map(p => p.scene)].join(' ').toLowerCase().includes(query));
  $('#results').innerHTML = matches.length ? matches.map(book =>
    `<a href="#read/${book.id}/cover"><img src="${art(book,'shelf')}" alt=""><span lang="en">${html(book.title)}</span>${icon('right')}</a>`
  ).join('') : `<p>${t('noMatches')}</p>`;
}

$$('[data-icon]').forEach(el => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)));
$$('[data-theme]').forEach(button => button.onclick = () => {
  dark = !dark;
  save('dark', dark);
  colorMode();
});
function bindPopup(button, panel) {
  function toggle(open) {
    panel.hidden = !open;
    button.setAttribute('aria-expanded', open);
  }
  button.onclick = () => toggle(panel.hidden);
  document.addEventListener('click', e => {
    if (!button.contains(e.target) && !panel.contains(e.target)) toggle(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.hidden) {
      e.preventDefault();
      toggle(false);
      button.focus();
    }
  });
}
bindPopup($('#language'), $('#languages'));
$$('[data-lang]').forEach(button => button.onclick = () => {
  lang = button.dataset.lang;
  save('language', lang);
  $('#language').click();
  translate();
  paintShelf();
});
$$('[data-layout]').forEach(button => button.onclick = () => {
  layout = button.dataset.layout;
  save('layout', layout);
  paintShelf();
});
document.addEventListener('click', e => {
  const button = e.target.closest('[data-heart]');
  if (!button) return;
  const book = findBook(button.dataset.heart);
  if (favorites.has(book.id)) favorites.delete(book.id);
  else favorites.add(book.id);
  save('favorites', [...favorites]);
  if (button.closest('.opening')) {
    button.outerHTML = heartButton(book);
    $('.opening .heart').focus({preventScroll:true});
    return;
  }
  if (button.closest('#reader')) button.outerHTML = heartButton(book);
  paintShelf();
  const parent = $('#reader').hidden ? '#collection' : '#reader';
  $(parent + ` [data-heart="${book.id}"]`)?.focus({preventScroll:true});
});
$('#find').onclick = () => {
  $('#query').value = '';
  search();
  $('#search-dialog').showModal();
};
$('#query').oninput = search;
$('#query').onkeydown = e => {
  if (e.key === 'Enter') $('#results a')?.click();
};
$('#results').onclick = e => { if (e.target.closest('a')) $('#search-dialog').close(); };
$('#about').onclick = () => $('#about-dialog').showModal();
$$('[data-close]').forEach(button => button.onclick = () => button.closest('dialog').close());
$$('dialog').forEach(dialog => dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
}));
translate();
