'use strict';

const reader = $('#reader');
const desk = $('#desk');
const spread = $('#spread');
const singlePage = matchMedia('(max-width: 750px), (max-aspect-ratio: 9/10)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let book, page, order, turn, pointer, speaking;
let fontScale = load('size', 100);
let returnFocus;
let noticeTimer;
const frontMatter = ['cover','dedication','copyright'];
const pageName = p => typeof p === 'number' ? t('page') + ' ' + num(p) : t(p);
const chapterName = p => typeof p === 'number' ? book.pages[p-1].scene : t(p);

// Each digit picks one of nine paper figures, in scene order.
const figures = {
  '01': '00112101101220112200',
  '02': '03444334334035535433',
  '03': '00666687886777766860'
};
function standee(index) {
  const x = index % 3 * 50;
  const y = Math.floor(index / 3) * 50;
  return `<button class="foldout" aria-label="${t('replay')}" title="${t('replay')}" ${reducedMotion.matches ? 'disabled' : ''}>
    <span class="foot"></span><span class="support"></span>
    <span class="cutout" style="background-position:${x}% ${y}%"></span>
    <span class="spark one"></span><span class="spark two"></span>
  </button>`;
}
function renderPage(target) {
  let left, right;
  const scene = book.pages[target-1];
  if (scene) {
    left = `<figure><img class="picture" src="${art(book,scene.key)}" alt="${html(scene.alt)}">
            <figcaption>${html(scene.scene)}</figcaption></figure>`;
    right = standee(Number(figures[book.id]?.[target-1] || 0)) + scene.content +
        `<small class="folio">${target}</small>`;
  } else if (target === 'cover') {
    left = `<img class="cover" src="${art(book,'cover')}" alt="${html(book.coverAlt)}">`;
    right = `<div class="introduction" lang="${lang}">${badge(book)}
      <h2 lang="en">${html(book.title)}</h2><p>${html(book.intro[lang])}</p>
      <div class="actions"><button class="primary" data-start data-icon="book">${icon('book')}${readingLabel(book)}</button>${heartButton(book)}</div>
      ${progress[book.id] > 1 ? `<button class="restart" data-page="1">${t('fromStart')}</button>` : ''}
      <p class="tagline" lang="en">${html(book.tagline)}</p></div>`;
  } else {
    const last = book.pages.at(-1);
    left = target === 'end' ? `<img class="picture" src="${art(book,last.key)}" alt="${html(last.alt)}">` :
      `<img class="cover" src="${art(book,'cover')}" alt="${html(book.coverAlt)}">`;
    right = book[target];
    if (target === 'end') {
      const following = library[library.indexOf(book)+1];
      right += `<div class="actions" lang="${lang}"><button class="restart" data-page="1">${t('again')}</button>
        ${following ? `<button class="primary" data-next-book="${following.id}">${t('nextBook')} ${icon('right')}</button>` : `<button class="primary" data-back>${t('back')}</button>`}</div>`;
    }
  }
  return `<div class="leaf left">${left}</div><div class="leaf right">${right}</div>`;
}

function popUp() {
  const popup = $('.foldout');
  if (!popup || reducedMotion.matches) return;
  popup.classList.remove('rise');
  void popup.offsetWidth;
  popup.classList.add('rise');
}
function setPage(next, opening = false) {
  page = next;
  spread.innerHTML = renderPage(page);
  spread.dataset.page = typeof page === 'number' ? 'story' : page;
  desk.scrollTop = 0;
  if (typeof page === 'number' || page === 'end') {
    progress[book.id] = page;
    progress.last = book.id;
    save('progress', progress);
  }
  const index = order.indexOf(page);
  $('#counter').textContent = pageName(page) + (typeof page === 'number' ? ' / ' + num(book.pages.length) : '');
  $('#previous').disabled = index === 0;
  $('#next').disabled = index === order.length-1;
  const range = $('#progress');
  range.max = order.length-1;
  range.value = index;
  range.setAttribute('aria-valuetext', $('#counter').textContent);
  range.style.setProperty('--percent', 100 * index / Number(range.max) + '%');
  document.title = `${book.title} · ${pageName(page)}`;
  history.replaceState(history.state, '', `#read/${book.id}/${page}`);
  for (const neighbor of [index-1, index+1]) {
    const scene = book.pages[order[neighbor]-1];
    if (scene) {
      const image = new Image();
      image.src = art(book, scene.key);
    }
  }
  if (opening && !reducedMotion.matches) {
    const leaf = spread.lastElementChild;
    leaf.animate([{transform:'perspective(1700px) rotateY(-64deg)',opacity:0.25},
                  {transform:'perspective(1700px) rotateY(0deg)',opacity:1}], {duration:510,easing:'ease-out'});
  }
  popUp();
}

// Bend a sheet into narrow, connected strips. Both faces are real page content.
// Each strip starts at the previous one's outer edge, preserving the paper length.
function makeSheet(front, back, direction, width, height, mobile) {
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.style.setProperty('--across', direction === 1 ? '90deg' : '-90deg');
  sheet.style.perspective = (width * 5) + 'px';
  const count = mobile ? 12 : 16;
  const step = width / count;
  const parts = [];
  for (let i = 0; i < count; i++) {
    const strip = document.createElement('div');
    strip.className = 'strip';
    strip.style.width = (step + .7) + 'px';
    strip.style.transformOrigin = direction === 1 ? 'left' : 'right';
    strip.style.left = (mobile ? 0 : width) - (direction === 1 ? 0 : step + .7) + 'px';
    for (const [side, original] of [front,back].entries()) {
      if (!original) continue;
      const face = document.createElement('div');
      face.className = side ? 'face rear' : 'face';
      const leaf = original.cloneNode(true);
      leaf.style.width = width + 'px';
      leaf.style.height = height + 'px';
      leaf.style.left = -(direction === (side ? -1 : 1) ? i : count-1-i) * step + 'px';
      face.append(leaf);
      strip.append(face);
    }
    sheet.append(strip);
    parts.push(strip);
  }
  return {sheet, bend(fraction) {
    let x = 0, z = 0;
    const curve = Math.sin(Math.PI * fraction);
    const slope = curve * 1.13;
    const angleAt = i => Math.PI * fraction + slope * (.5 - i/count);
    const shadeAt = i => curve * (.06 + .26 * Math.sin(angleAt(i)) ** 4);
    for (const [i, strip] of parts.entries()) {
      const angle = angleAt(i+.5);
      strip.style.transform = `translate3d(${x}px,0,${z}px) rotateY(${-direction * angle}rad)`;
      strip.style.setProperty('--from', shadeAt(i));
      strip.style.setProperty('--to', shadeAt(i+1));
      x += direction * step * Math.cos(angle);
      z += step * Math.sin(angle);
    }
  }};
}

function beginTurn(target) {
  stopVoice();
  if (reducedMotion.matches) { setPage(target); return; }
  const forward = order.indexOf(target) > order.indexOf(page);
  const mobile = singlePage.matches;
  const direction = forward || mobile ? 1 : -1;
  const width = spread.clientWidth / (mobile ? 1 : 2);
  const height = spread.clientHeight;
  const overlay = document.createElement('div');
  overlay.className = 'motion';
  overlay.inert = true;
  overlay.setAttribute('aria-hidden','true');
  const other = spread.cloneNode(false);
  other.removeAttribute('id');
  other.dataset.page = typeof target === 'number' ? 'story' : target;
  other.innerHTML = renderPage(target);
  const current = spread.cloneNode(true);
  current.removeAttribute('id');
  const base = mobile && !forward ? current : other;
  const moving = mobile && !forward ? other : current;
  const fixed = forward ? 0 : 1;
  overlay.append(base);
  if (!mobile) {
    const still = current.children[fixed].cloneNode(true);
    still.classList.add('still');
    overlay.append(still);
  }
  const front = mobile ? moving : current.children[1-fixed];
  const back = mobile ? null : other.children[fixed];
  const {sheet,bend} = makeSheet(front, back, direction, width, height, mobile);
  overlay.append(sheet);
  spread.append(overlay);
  spread.classList.add('turning');
  const shade = document.createElement('div');
  shade.className = 'page-shadow';
  overlay.insertBefore(shade, sheet);
  turn = {target, overlay, width, position:0, drag(position) {
    this.position = Math.max(0,Math.min(1, position));
    const f = mobile && !forward ? 1 - this.position : this.position;
    // On phones the outgoing sheet travels just past the left edge.
    bend(mobile ? f * .72 : f);
    const edge = Math.cos(Math.PI * f * (mobile ? .72 : 1));
    shade.style.opacity = Math.sin(Math.PI * f) * .32;
    shade.style.transform = `translateX(${direction * width * edge}px)`;
    overlay.style.setProperty('--fold', Math.min(1, this.position * 5));
  }};
  turn.drag(0);
}

function finishTurn(commit) {
  if (!turn) return;
  const target = turn.target;
  cancelAnimationFrame(turn.frame);
  turn.overlay.remove();
  turn = null;
  spread.classList.remove('turning');
  if (commit) setPage(target);
  else popUp();
}
function settle(commit = true) {
  if (!turn) return;
  const start = performance.now();
  const from = turn.position;
  const delta = (commit ? 1 : 0) - from;
  const duration = Math.max(150, Math.abs(delta) * (commit ? 780 : 430));
  function animate(now) {
    const time = Math.min(1, Math.max(0, (now-start)/duration));
    turn.drag(from + delta * (.5 - Math.cos(time * Math.PI) / 2));
    if (time < 1) turn.frame = requestAnimationFrame(animate);
    else finishTurn(commit);
  }
  turn.frame = requestAnimationFrame(animate);
}
function go(target) {
  if (turn || !order.includes(target) || page === target) return;
  pointer = null;
  beginTurn(target);
  settle();
}
function advance(delta) {
  go(order[order.indexOf(page)+delta]);
}
$('#previous').onclick = () => advance(-1);
$('#next').onclick = () => advance(1);
$('#progress').oninput = e => {
  finishTurn(false);
  stopVoice();
  setPage(order[Number(e.target.value)]);
};

spread.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0 || turn || e.target.closest('button,a,input')) return;
  pointer = {x:e.clientX, y:e.clientY, id:e.pointerId, start:performance.now()};
  spread.setPointerCapture(e.pointerId);
});
spread.addEventListener('pointermove', e => {
  if (!pointer || e.pointerId !== pointer.id) return;
  const dx = pointer.x - e.clientX, dy = pointer.y - e.clientY;
  if (!pointer.direction) {
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { pointer = null; return; }
    if (Math.abs(dx) < 10) return;
    pointer.direction = Math.sign(dx);
    const target = order[order.indexOf(page)+pointer.direction];
    if (target === undefined) { pointer = null; return; }
    if (!reducedMotion.matches) beginTurn(target);
  }
  if (turn) turn.drag(pointer.direction * dx / turn.width);
});
spread.addEventListener('pointerup', e => {
  if (!pointer || e.pointerId !== pointer.id) return;
  const dx = pointer.x - e.clientX;
  if (pointer.direction) {
    const distance = pointer.direction * dx;
    const commit = distance > 65 || (distance > 24 && performance.now()-pointer.start < 310);
    if (turn) settle(commit);
    else if (commit) advance(pointer.direction);
  } else if (Math.abs(dx) < 8 && Math.abs(pointer.y-e.clientY) < 8) {
    const rect = spread.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    if (x < .22 || x > .78) advance(x < .22 ? -1 : 1);
  }
  pointer = null;
});
spread.addEventListener('pointercancel', () => {
  if (pointer && turn) settle(false);
  pointer = null;
});
spread.addEventListener('lostpointercapture', () => {
  if (pointer && turn) settle(false);
  pointer = null;
});
window.addEventListener('resize', () => {
  if (turn) finishTurn(!pointer);
  pointer = null;
});

spread.addEventListener('click', e => {
  if (turn) return;
  const button = e.target.closest('button');
  if (!button) return;
  if (button.matches('.foldout')) popUp();
  if (button.hasAttribute('data-start')) go(atEnd(book) ? 1 : progress[book.id] || 1);
  if (button.dataset.page) go(Number(button.dataset.page));
  if (button.dataset.nextBook) openBook(findBook(button.dataset.nextBook), 'cover');
  if (button.hasAttribute('data-back')) leave();
});
$('#contents').onclick = () => {
  const menu = $('#chapters');
  $('#chapter-list').innerHTML = order.map((p,i) =>
    `<button data-index="${i}" ${p === page ? 'aria-current="page"' : ''}>
      <span>${typeof p === 'number' ? num(p) : icon('book')}</span>${html(chapterName(p))}</button>`
  ).join('');
  menu.showModal();
  $('#chapter-list [aria-current]').scrollIntoView({block:'nearest',behavior:'instant'});
};
$('#chapter-list').onclick = e => {
  const button = e.target.closest('button');
  if (button) {
    $('#chapters').close();
    go(order[button.dataset.index]);
  }
};

function setScale(size) {
  fontScale = Math.min(160,Math.max(80,size));
  reader.style.setProperty('--scale',fontScale/100);
  $('#scale').textContent = fontScale + '%';
  $('#decrease').disabled = fontScale <= 80;
  $('#increase').disabled = fontScale >= 160;
  save('size',fontScale);
}
bindPopup($('#font-size'),$('#fonts'));
$('#decrease').onclick = () => setScale(fontScale-10);
$('#increase').onclick = () => setScale(fontScale+10);
setScale(fontScale);
$('#maximize').hidden = !document.fullscreenEnabled;
$('#maximize').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await reader.requestFullscreen();
  } catch { $('#maximize').hidden = true; }
};
document.addEventListener('fullscreenchange', () => {
  const full = document.fullscreenElement;
  $('#maximize').innerHTML = icon(full ? 'shrink' : 'expand');
  label($('#maximize'), t(full ? 'exitFull' : 'full'));
});

function notice(text) {
  clearTimeout(noticeTimer);
  $('#notice').textContent = text;
  $('#notice').hidden = false;
  noticeTimer = setTimeout(() => $('#notice').hidden = true, 4000);
}
const voice = $('#read-aloud');
voice.hidden = !('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window);
let startTimer, previousAudioType;
function preferredVoice() {
  const rank = v => (/premium/i.test(v.name) ? 40 : /enhanced|natural/i.test(v.name) ? 30 : 0)
    + (/^en[-_]US$/i.test(v.lang) ? 4 : 0) + (v.default ? 2 : 0);
  return speechSynthesis.getVoices().filter(v => /^en([-_]|$)/i.test(v.lang) && v.localService)
    .sort((a,b) => rank(b) - rank(a))[0];
}
if (!voice.hidden) speechSynthesis.getVoices();
function stopVoice(cancel = true) {
  clearTimeout(startTimer);
  if (speaking) {
    speaking = null;
    if (cancel) speechSynthesis.cancel();
    if (previousAudioType != null) {
      try { navigator.audioSession.type = previousAudioType; } catch {}
      previousAudioType = null;
    }
  }
  voice.innerHTML = icon('audio');
  label(voice,t('listen'));
}
voice.onclick = () => {
  if (turn) return;
  if (speaking) { stopVoice(); return; }
  const text = page === 'cover' ? book.title + '. ' + book.intro.en :
    (spread.querySelector('.story-card-inner,.doc-card-portrait')?.innerText || '');
  if (!text.trim()) return notice(t('unavailable'));
  // Printed line breaks can split a sentence. Let punctuation set the pauses.
  const utterance = new SpeechSynthesisUtterance(text.trim().replace(/\s+/g, ' '));
  speaking = utterance;
  const selected = preferredVoice();
  if (selected) utterance.voice = selected;
  utterance.lang = selected?.lang || 'en-US';
  utterance.rate = .94;
  utterance.volume = 1;
  const failed = () => {
    if (speaking === utterance) { stopVoice(); notice(t('unavailable')); }
  };
  utterance.onstart = () => { if (speaking === utterance) clearTimeout(startTimer); };
  utterance.onend = () => { if (speaking === utterance) stopVoice(false); };
  utterance.onerror = failed;
  voice.innerHTML = icon('stop');
  label(voice,t('stop'));
  // Keep playback inside the tap, including when Safari resumes from background.
  try {
    if (navigator.audioSession) {
      previousAudioType = navigator.audioSession.type;
      navigator.audioSession.type = 'playback';
    }
  } catch {}
  startTimer = setTimeout(() => {
    if (!speechSynthesis.speaking) failed();
  }, 5000);
  try {
    if (speechSynthesis.paused) speechSynthesis.resume();
    speechSynthesis.speak(utterance);
  } catch { failed(); }
};
window.addEventListener('pagehide', stopVoice);

function openBook(selected, p) {
  finishTurn(false);
  stopVoice();
  if (reader.hidden) {
    returnFocus = document.activeElement;
    for (const el of $$('body > .topbar, main, footer')) el.inert = true;
    reader.hidden = false;
    $('#leave').focus({preventScroll:true});
  }
  book = selected;
  order = [...frontMatter, ...book.pages.map((_,i)=> i+1), 'end'];
  $('#reading-title').textContent = book.title;
  setPage(order.includes(p) ? p : 'cover', true);
}
function leave() {
  if (document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  if (history.state?.fromShelf) history.back();
  else location.replace('#' + activeShelf);
}
$('#leave').onclick = leave;
document.addEventListener('keydown', e => {
  if (reader.hidden || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || $('#chapters').open) return;
  if (e.key === 'Escape') { leave(); return; }
  if (e.target.matches('input') || (e.key === ' ' && e.target.closest('button'))) return;
  if (['ArrowRight','PageDown',' '].includes(e.key)) { e.preventDefault(); advance(1); }
  if (['ArrowLeft','PageUp'].includes(e.key)) { e.preventDefault(); advance(-1); }
});
function route() {
  const [,view,id,part] = location.hash.split(/[#/]/);
  if (view === 'read' && findBook(id)) {
    openBook(findBook(id), /^\d+$/.test(part) ? Number(part) : part);
    return;
  }
  const returning = !reader.hidden;
  if (returning) {
    stopVoice();
    finishTurn(false);
    $('#chapters').close();
    $('#fonts').hidden = true;
    $('#font-size').setAttribute('aria-expanded','false');
    reader.hidden = true;
    for (const el of $$('body > .topbar, main, footer')) el.inert = false;
    spread.innerHTML = '';
  }
  activeShelf = ['books','favorites'].includes(view) ? view : 'home';
  document.title = siteTitle;
  paintShelf();
  if (returning) {
    if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
    else $(`[data-volume="${book.id}"] .binding, #collection a[href="#read/${book.id}/cover"]`)?.focus({preventScroll:true});
  } else if (activeShelf === 'books') $('#books').scrollIntoView();
  else window.scrollTo(0,0);
}
document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#read/"]');
  if (!e.defaultPrevented && link && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
    e.preventDefault();
    history.pushState({fromShelf:true},'',link.hash);
    route();
  }
});
window.addEventListener('hashchange', route);
