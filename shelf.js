'use strict';

function spine(book) {
  const title = book.title.replace(/^Wormie and the /, '');
  return `<article class="volume card" data-volume="${book.id}">
    <a class="binding" href="${readingLink(book)}" aria-label="${html(book.title)}">
      <span class="number">${bookNumber(book)}</span>
      <strong lang="en">${html(title)}</strong>
      <img draggable="false" src="${art(book,'shelf')}" alt="">
      ${book.preview ? '<small>'+t('preview')+'</small>' : ''}
    </a></article>`;
}

let pull, opening;
const rack = $('#collection');
const shelfTrack = $('#shelf-track');
const shelfBack = $('#shelf-back');
const shelfForward = $('#shelf-forward');

function updateShelfControls() {
  const max = shelfTrack.scrollWidth - shelfTrack.clientWidth;
  const sliding = rack.classList.contains('grid') && max > 1;
  shelfTrack.toggleAttribute('data-slider', sliding);
  $('#shelf-arrows').hidden = !sliding;
  shelfBack.disabled = shelfTrack.scrollLeft <= 1;
  shelfForward.disabled = shelfTrack.scrollLeft >= max - 1;
  $('#hint').textContent = t(sliding ? 'shelfSlide' : 'shelfPull');
}

for (const [button, direction] of [[shelfBack,-1], [shelfForward,1]]) {
  button.onclick = () => shelfTrack.scrollBy({
    left: direction * shelfTrack.clientWidth * .8,
    behavior: reducedMotion.matches ? 'instant' : 'smooth',
  });
}
shelfTrack.addEventListener('scroll', updateShelfControls, {passive:true});
const shelfSize = new ResizeObserver(updateShelfControls);
shelfSize.observe(shelfTrack);
shelfSize.observe(rack);

function cancelPull() {
  if (!pull) return;
  pull.el.removeAttribute('style');
  pull.el.classList.remove('dragging');
  pull = null;
}
rack.addEventListener('pointerdown', e => {
  const el = e.target.closest('.binding');
  if (!el || e.button || !e.isPrimary || opening) return;
  pull = {el, x:e.clientX, y:e.clientY, id:e.pointerId, scrollLeft:shelfTrack.scrollLeft};
  el.setPointerCapture(e.pointerId);
});
rack.addEventListener('dragstart', e => {if (pull) e.preventDefault();});
rack.addEventListener('pointermove', e => {
  if (!pull || e.pointerId !== pull.id) return;
  const dx = e.clientX-pull.x, dy = e.clientY-pull.y;
  pull.distance = Math.hypot(dx,dy);
  if (pull.distance < 5 && !pull.moved) return;
  if (!pull.moved) {
    pull.moved = true;
    pull.sliding = shelfTrack.hasAttribute('data-slider') && Math.abs(dx) > Math.abs(dy);
  }
  if (pull.sliding) {
    if (e.pointerType !== 'touch') shelfTrack.scrollLeft = pull.scrollLeft - dx;
    return;
  }
  pull.el.classList.add('dragging');
  const zoom = Math.min(pull.distance/300, .23);
  pull.el.style.transform = `translate(${dx*.8}px,${dy*.8-12}px) scale(${1+zoom}) rotate(${dx*.05}deg)`;
});
rack.addEventListener('pointercancel', cancelPull);
rack.addEventListener('lostpointercapture', cancelPull);
rack.addEventListener('pointerup', e => {
  if (!pull || pull.id !== e.pointerId) return;
  const {el,moved,distance,sliding} = pull;
  if (moved) {
    // Ignore the synthetic click even when a short drag springs back.
    el.dataset.dragged = 'yes';
    setTimeout(()=>delete el.dataset.dragged,400);
    if (!sliding && distance >= 32) lift(el);
  }
  cancelPull();
});
rack.addEventListener('click', e => {
  const el = e.target.closest('.binding');
  if (!el || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  if (!el.dataset.dragged || !e.detail) lift(el);
});

function lift(el) {
  if (opening) return;
  const rect = el.getBoundingClientRect();
  const selected = findBook(el.closest('.volume').dataset.volume);
  const url = el.hash;
  const enter = () => {
    history.pushState({fromShelf:true},'',url);
    route();
  };

  const stage = document.createElement('dialog');
  stage.className = 'opening';
  stage.setAttribute('aria-label',selected.title);
  stage.innerHTML = `<button class="hardback" aria-label="${readingLabel(selected)}"><div class="boards">
    <img src="${art(selected,'cover')}" alt="">
    <strong>${html(selected.title)}</strong></div></button>${heartButton(selected)}<span class="open-hint">${lang === 'my' ? 'အဖုံးကို နှိပ်ပြီး ဖတ်ပါ' : 'Tap the cover to read'}</span>${downloads(selected)}<button class="dismiss round" aria-label="${t('close')}">${icon('close')}</button>`;
  document.body.append(stage);
  stage.showModal();
  opening = stage;
  el.parentElement.style.visibility = 'hidden';
  const block = stage.firstElementChild;
  const board = block.firstElementChild;
  const x = rect.left+rect.width/2-innerWidth/2;
  const y = rect.top+rect.height/2-innerHeight/2;
  const scale = rect.height/block.offsetHeight;
  const startHash = location.hash;
  const cleanup = () => {
    stage.remove();
    el.parentElement.style.visibility = '';
    opening = null;
    paintShelf();
    $(`[data-volume="${selected.id}"] .binding`)?.focus({preventScroll:true});
    window.removeEventListener('hashchange',cleanup);
  };
  stage.oncancel = cleanup;
  stage.onclick = e => { if (!block.contains(e.target) && !e.target.closest('[data-heart], .downloads')) cleanup(); };
  window.addEventListener('hashchange',cleanup);
  if (!reducedMotion.matches) block.animate([
    {transform:`translate(${x}px,${y}px) rotateY(-80deg) scale(${scale})`},
    {transform:`translate(${x*.75}px,${y*.7-42}px) rotateY(-62deg) rotateZ(-7deg) scale(${scale})`,offset:.22},
    {transform:'rotateY(12deg) rotateZ(4deg) scale(1.035)',offset:.78},
    {transform:'rotateY(0deg)'}
  ],{duration:720,easing:'ease-in-out'});
  block.onclick = () => {
    block.onclick = null;
    if (reducedMotion.matches) { cleanup(); enter(); return; }
    stage.classList.add('unfold');
    for (const animation of block.getAnimations()) animation.finish();
    board.animate([{transform:'rotateY(0deg)'},{transform:'rotateY(-157deg)'}],
      {duration:560,easing:'ease-in-out',fill:'forwards'});
    block.animate([{opacity:1},{opacity:0,transform:'scale(1.35)'}],
      {delay:310,duration:260,fill:'forwards'}).onfinish = () => {
      if (opening !== stage) return;
      cleanup();
      if (startHash === location.hash) enter();
    };
  };
}
route();
