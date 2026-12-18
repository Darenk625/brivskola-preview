(()=>{'use strict';
const doc=document.documentElement;
// Keep the WhatsApp shortcut clear of the contact action, inline application and step controls.
const protectedControls=Array.from(document.querySelector('main .contact-list')
 ? document.querySelectorAll('main .lead-form button[type=submit]')
 : document.querySelectorAll('.blok6__apply, .signup .lead-form, .journey__dots, .study-compare__panel'));
const chatFloat=protectedControls.length&&document.querySelector('.footer .wa');
if(chatFloat){
 let contactFrame=0;
 const clearance=()=>{
  contactFrame=0;
  const w=chatFloat.getBoundingClientRect();
  const cover=w.width&&protectedControls.some(el=>{
   const a=el.getBoundingClientRect();
   return a.width&&a.top<innerHeight&&a.bottom>0&&w.left<a.right&&w.right>a.left&&w.top<a.bottom&&w.bottom>a.top;
  });
  document.body.classList.toggle('k222-contact-clear',Boolean(cover));
 };
 const queueClearance=()=>{if(!contactFrame)contactFrame=requestAnimationFrame(clearance)};
 for(const ev of ['resize','scroll'])window.addEventListener(ev,queueClearance,{passive:true});
 for(const ev of ['focusin','focusout'])document.addEventListener(ev,queueClearance);
 if(window.visualViewport)window.visualViewport.addEventListener('resize',queueClearance,{passive:true});
 if('ResizeObserver' in window){
  const sizes=new ResizeObserver(queueClearance);
  protectedControls.forEach(el=>sizes.observe(el));
 }
 queueClearance();
}

function capArt(){
 const k=parseFloat(getComputedStyle(doc).fontSize)/16;
 if(Number.isFinite(k)&&k>0)doc.style.setProperty('--k222-root-k',String(k));
}
capArt();
window.addEventListener('resize',capArt,{passive:true});
const opts = new URLSearchParams(location.search);
for (const [q,k] of [['garantija','k222Guarantee'],['zayavka','k222Sign']]) {
 const value=opts.get(q);
 if(value==='a'||value==='b'||value==='c')doc.dataset[k]=value;
}

const noMotion=matchMedia('(prefers-reduced-motion: reduce)');
const motion=()=>!noMotion.matches&&!doc.classList.contains('calm')&&['2','3'].includes(doc.dataset.perf);
const pulse=(e,cl)=>{if(!e||!motion())return;e.classList.remove(cl);requestAnimationFrame(()=>{if(motion())e.classList.add(cl)})};
const scenes=[...document.querySelectorAll('.page-head,.garantija,#ka-iestaties')].filter(el=>!el.classList.contains('page-head')||Array.from(el.children).some(child=>child.classList.contains('k22-page-art')));
if('IntersectionObserver' in window){
 const io=new IntersectionObserver(events=>events.forEach(e=>{
  e.target.classList.toggle('k22-visit',e.isIntersecting);
  if(e.isIntersecting&&motion()&&!e.target.classList.contains('k22-on'))e.target.classList.add('k22-on');
 }),{threshold:.13});scenes.forEach(e=>io.observe(e));
}
const hub=document.querySelector('.info-hub');
if(hub&&'MutationObserver' in window){


 const panels=hub.querySelector('[data-tabs]');
 let sizing=null;
 if(panels&&typeof panels.animate==='function'){
  const resizeTabs=()=>{
   if(!motion())return;
   const from=panels.getBoundingClientRect().height;
   if(sizing)sizing.cancel();
   requestAnimationFrame(()=>{
    if(!motion())return;
    const to=panels.getBoundingClientRect().height;
    if(Math.abs(from-to)<1)return;
    panels.classList.add('k22-tab-sizing');
    sizing=panels.animate([{height:from+'px'},{height:to+'px'}],{duration:285,easing:'cubic-bezier(.22,.65,.25,1)'});
    const thisRun=sizing;
    const finish=()=>{if(sizing===thisRun){sizing=null;panels.classList.remove('k22-tab-sizing')}};
    thisRun.oncancel=finish;thisRun.onfinish=finish;
   });
  };
  panels.addEventListener('click',e=>{if(e.target.closest('[role=tab]'))resizeTabs()},true);
  panels.addEventListener('keydown',e=>{if(e.target.closest('[role=tab]')&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key))resizeTabs()},true);
 }

 const tabList=hub.querySelector('[role=tablist]');
 if(tabList){
  const media=matchMedia('(min-width:69rem) and (hover:hover) and (pointer:fine)');
  function orient(){tabList.setAttribute('aria-orientation',media.matches?'vertical':'horizontal')}
  orient();media.addEventListener('change',orient);
  const pill=document.createElement('span');
  pill.className='info-hub__pill';
  pill.setAttribute('aria-hidden','true');
  tabList.prepend(pill);
  let indicatorFrame=0,target=null;
  function placePill(){
   indicatorFrame=0;
   const box=tabList.getBoundingClientRect();
   const active=[...tabList.querySelectorAll('button[aria-selected="true"]')].map(button=>({button,rect:button.getBoundingClientRect()})).filter(a=>a.rect.width&&a.rect.height);
   const visible=a=>Math.max(0,Math.min(box.right,a.rect.right)-Math.max(box.left,a.rect.left))*Math.max(0,Math.min(box.bottom,a.rect.bottom)-Math.max(box.top,a.rect.top));
   const next=active.sort((a,b)=>visible(b)-visible(a))[0];
   if(!next)return;
   if(target!==next.button){target?.classList.remove('is-pill-target');target=next.button;target.classList.add('is-pill-target');}
   const r=next.rect;
   pill.style.setProperty('--hub-x',(r.left-box.left+tabList.scrollLeft-tabList.clientLeft)+'px');
   pill.style.setProperty('--hub-y',(r.top-box.top+tabList.scrollTop-tabList.clientTop)+'px');
   pill.style.setProperty('--hub-w',r.width+'px');pill.style.setProperty('--hub-h',r.height+'px');
   if(!tabList.classList.contains('is-pill-ready'))requestAnimationFrame(()=>tabList.classList.add('is-pill-ready'));
  }
  const queuePill=()=>{if(!indicatorFrame)indicatorFrame=requestAnimationFrame(placePill)};
  new MutationObserver(queuePill).observe(tabList,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-selected']});
  if('ResizeObserver' in window)new ResizeObserver(queuePill).observe(tabList);
  tabList.addEventListener('scroll',queuePill,{passive:true});
  window.addEventListener('resize',queuePill,{passive:true});
  document.fonts?.ready.then(queuePill);
  queuePill();
  tabList.addEventListener('keydown',e=>{
   if(!media.matches||e.altKey||e.ctrlKey||e.metaKey||!['ArrowUp','ArrowDown'].includes(e.key))return;
   const buttons=[...tabList.querySelectorAll('[role=tab]')],ix=buttons.indexOf(e.target);
   if(ix<0||!buttons.length)return;
   e.preventDefault();const target=buttons[(ix+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length];
   target.click();target.focus();
  });
 }

 const tabs=[...hub.querySelectorAll('[role=tabpanel]')];
 const ob=new MutationObserver(rows=>{for(const r of rows)if(!r.target.hidden&&tabs.includes(r.target))pulse(r.target,'k22-tab-fresh')});
 tabs.forEach(x=>ob.observe(x,{attributes:true,attributeFilter:['hidden']}));
}
const amount=document.querySelector('[data-calc-price]');
if(amount&&'MutationObserver' in window){
 const ob=new MutationObserver(()=>pulse(amount.closest('.calc'),'k22-calc-fresh'));
 ob.observe(amount,{subtree:true,characterData:true,childList:true});
}
})();
/* Fictional admissions examples with a visible label. Homepages only. */
(function () {
  const panel = document.querySelector('.blok6__apply');
  const main = document.querySelector('main');
  if (!panel || !main || !document.querySelector('.study-compare')) return;
  const ru = document.documentElement.lang === 'ru';
  const copy = ru
    ? ['Пример', 'К форме заявки', 'Закрыть уведомление']
    : ['Piemērs', 'Uz pieteikuma formu', 'Aizvērt paziņojumu'];
  const names = [
    ['Робертс', 'Roberts'],
    ['Рихардс', 'Rihards'],
    ['Даниелс', 'Daniels'],
    ['Густавс', 'Gustavs'],
    ['Маркусс', 'Markuss'],
    ['Артурс', 'Artūrs'],
    ['Эмилс', 'Emīls'],
    ['Мартиньш', 'Mārtiņš'],
    ['Кристапс', 'Kristaps'],
    ['Томс', 'Toms'],
    ['Янис', 'Jānis'],
    ['Микс', 'Miks'],
    ['Анна', 'Anna', true],
    ['Эмилия', 'Emīlija', true],
    ['Элина', 'Elīna', true],
    ['Лаура', 'Laura', true],
    ['Лаума', 'Lauma', true],
    ['Марта', 'Marta', true],
    ['Агнесе', 'Agnese', true],
    ['Лига', 'Līga', true],
    ['Даце', 'Dace', true],
    ['Илзе', 'Ilze', true],
    ['Криста', 'Krista', true],
    ['София', 'Sofija', true],
  ];
  const grades = [7, 8, 9, 10, 11, 12];
  const forms = [...document.querySelectorAll('main form')];
  const footer = document.querySelector('.footer');
  const nav = document.querySelector('.nav');
  const root = document.documentElement;
  const fit = matchMedia('(min-width: 17.5rem) and (min-height: 27rem)');
  const card = document.createElement('aside');
  card.className = 'admissions-tip';
  card.setAttribute('aria-label', ru ? 'Вымышленный пример поступления' : 'Izdomāts uzņemšanas piemērs');
  const label = document.createElement('span');
  label.className = 'admissions-tip__label';
  label.textContent = copy[0];
  const title = document.createElement('strong');
  let lastName = -1, lastGrade = -1;
  function randomIndex(size, previous) {
    if (previous < 0) return Math.floor(Math.random() * size);
    const index = Math.floor(Math.random() * (size - 1));
    return index >= previous ? index + 1 : index;
  }
  function nextTip() {
    lastName = randomIndex(names.length, lastName);
    lastGrade = randomIndex(grades.length, lastGrade);
    const [nameRU, nameLV, feminine] = names[lastName];
    const grade = grades[lastGrade];
    title.textContent = ru
      ? `${nameRU} ${feminine ? 'поступила' : 'поступил'} в ${grade}-й класс`
      : `${nameLV} iestājās ${grade}. klasē`;
  }
  const link = document.createElement('a');
  link.href = '#pieteikuma-forma';
  link.textContent = copy[1];
  const close = document.createElement('button');
  close.type = 'button';
  close.setAttribute('aria-label', copy[2]);
  close.textContent = '×';
  card.append(label, title, link, close);

  let armed = false, done = false, frame = 0, priorFocus = null;
  let due = 4500, started = 0, delay = 0;
  let remaining = 5000, readingSince = 0, dismissTimer = 0, pointerOver = false;
  function syncDismiss() {
    if (done || !card.isConnected) return;
    if (document.visibilityState === 'hidden' || pointerOver || card.contains(document.activeElement)) {
      if (dismissTimer) {
        clearTimeout(dismissTimer);
        dismissTimer = 0;
        remaining = Math.max(0, remaining - (performance.now() - readingSince));
      }
    } else if (!dismissTimer) {
      readingSince = performance.now();
      dismissTimer = setTimeout(() => {
        dismissTimer = 0;
        if (document.visibilityState !== 'hidden' && !pointerOver && !card.contains(document.activeElement)) rearm();
        else remaining = 0;
      }, remaining);
    }
  }
  const observer = new MutationObserver(queue);
  function rearm() {
    if (done) return;
    clearTimeout(dismissTimer);
    dismissTimer = 0;
    remaining = 5000;
    pointerOver = false;
    armed = false;
    card.remove();
    due = 30000 + Math.floor(Math.random() * 90001);
    armWhenVisible();
  }
  function armWhenVisible() {
    if (done || armed) { syncDismiss(); queue(); return; }
    if (document.visibilityState === 'hidden') {
      if (delay) { clearTimeout(delay); delay = 0; due = Math.max(0, due - (performance.now() - started)); }
    } else if (!delay) {
      started = performance.now();
      delay = setTimeout(() => { delay = 0; armed = true; queue(); }, due);
    }
  }
  const listeners = new AbortController();
  const options = {signal: listeners.signal, passive: true};
  function stop() {
    if (done) return;
    done = true;
    observer.disconnect();
    clearTimeout(delay); clearTimeout(dismissTimer);
    listeners.abort();
    cancelAnimationFrame(frame);
    card.remove();
  }
  function queue() {
    if (armed && !done && !frame) frame = requestAnimationFrame(check);
  }
  function near(el) {
    const rect = el?.getBoundingClientRect();
    return rect && rect.height > 0 && rect.top < innerHeight + 20 && rect.bottom > 0;
  }
  function check() {
    frame = 0;
    if (done || document.visibilityState === 'hidden') return;
    const editing = document.activeElement?.matches('input, textarea, select, [contenteditable=true]');
    const cramped = window.visualViewport && (visualViewport.height < innerHeight * .74 || visualViewport.scale > 1.15);
    const overlay = document.querySelector('dialog[open], .nav.is-open') || root.hasAttribute('data-k223-cookie-space');
    const passed = panel.getBoundingClientRect().bottom <= 0;
    const interrupt = !fit.matches || cramped || editing || overlay;
    const blocked = passed || interrupt || forms.some(near) || near(footer);
    if (card.isConnected) {
      if (interrupt && !card.contains(document.activeElement)) rearm();
    } else if (!blocked && !location.hash) {
      nextTip();
      panel.tabIndex = -1;
      if (!panel.hasAttribute('aria-label')) panel.setAttribute('aria-label', ru ? 'Заявка на обучение' : 'Pieteikums mācībām');
      main.before(card);
      syncDismiss();
    }
  }
  card.addEventListener('focusin', e => {
    if (!card.contains(e.relatedTarget)) priorFocus = e.relatedTarget;
    syncDismiss();
  });
  card.addEventListener('focusout', () => { queue(); queueMicrotask(syncDismiss); });
  card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { pointerOver = true; syncDismiss(); } });
  card.addEventListener('pointerleave', () => { pointerOver = false; syncDismiss(); });
  card.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); dismissExample(); }
  });
  function dismissExample() {
    if (card.contains(document.activeElement)) {
      const target = priorFocus?.isConnected && priorFocus !== document.body ? priorFocus : main;
      target.focus({preventScroll:true});
    }
    rearm();
  }
  close.addEventListener('click', dismissExample);
  link.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    try { history.pushState(null, '', link.hash); } catch (_) { location.hash = link.hash; }
    panel.scrollIntoView({block:'start', behavior:'instant'});
    panel.focus({preventScroll:true});
    stop();
  });
  window.addEventListener('scroll', queue, options);
  window.addEventListener('resize', queue, options);
  window.visualViewport?.addEventListener('resize', queue, options);
  document.addEventListener('visibilitychange', armWhenVisible, options);
  armWhenVisible();
  document.addEventListener('focusin', queue, options);
  document.addEventListener('focusout', queue, options);
  observer.observe(root, {attributes:true, attributeFilter:['data-k223-cookie-space']});
  if (nav) observer.observe(nav, {attributes:true, attributeFilter:['class']});
  document.querySelectorAll('dialog').forEach(el => observer.observe(el, {attributes:true, attributeFilter:['open']}));
})();



/* Academy background: attach media only near the section and only on an eligible device. */
(() => {
  const bg = document.querySelector('.blok6__feature > .akademija-bg');
  if (!bg || !('IntersectionObserver' in window) || !('MutationObserver' in window) || location.protocol === 'file:') return;
  const root = document.documentElement;
  const wide = matchMedia('(min-width: 761px)');
  const less = matchMedia('(prefers-reduced-motion: reduce)');
  const smallTouch = matchMedia('(pointer:coarse) and (max-height: 500px)');
  const net = navigator.connection;
  let near = false, inView = false, failed = false, wantMotion = true;
  let video = null, pending = false, watch = 0, playRun = 0, qualityStart = null, checked = false;
  function eligible() {
    const ua = navigator.userAgent;
    const tablet = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const phone = /iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua) ||
      (!tablet && (navigator.userAgentData?.mobile === true || smallTouch.matches));
    const weak = !!net?.saveData || /^(slow-2g|2g|3g)$/.test(net?.effectiveType || '') ||
      (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 4) <= 2;
    return wantMotion && wide.matches && !phone && !weak && !less.matches &&
      (root.dataset.perf === '2' || root.dataset.perf === '3') && !root.classList.contains('calm');
  }
  function stopWatch() { clearTimeout(watch); watch = 0; }
  function pause(current) {
    ++playRun; pending = false; stopWatch(); current.pause();
  }
  function discard() {
    const previous = video;
    video = null; checked = false; qualityStart = null;
    bg.classList.remove('is-playing');
    if (!previous) return;
    pause(previous);
    previous.replaceChildren();
    previous.removeAttribute('src');
    previous.load();
    previous.remove();
  }
  function fail(current) {
    if (video !== current) return;
    failed = true; discard();
  }
  function mount() {
    const img = bg.querySelector('img');
    const v = document.createElement('video');
    if (!img || !img.src || typeof v.canPlayType !== 'function') { failed = true; return; }
    const choices = [
      ['akademija-fons.webm', 'video/webm; codecs="av01.0.08M.08"'],
      ['akademija-fons.mp4', 'video/mp4; codecs="avc1.640028"']
    ].filter(([, type]) => v.canPlayType(type));
    if (!choices.length) { failed = true; return; }
    video = v;
    v.preload = 'metadata'; v.muted = true; v.defaultMuted = true;
    v.loop = true; v.playsInline = true; v.disablePictureInPicture = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
    v.addEventListener('playing', () => {
      if (video !== v || !inView || document.hidden || !eligible()) return;
      pending = false; stopWatch(); bg.classList.add('is-playing');
      if (!checked && !qualityStart && v.getVideoPlaybackQuality) {
        const q = v.getVideoPlaybackQuality();
        qualityStart = [q.totalVideoFrames, q.droppedVideoFrames];
      }
    });
    v.addEventListener('timeupdate', () => {
      if (video !== v || !qualityStart || checked || !inView || document.hidden) return;
      const q = v.getVideoPlaybackQuality();
      const total = q.totalVideoFrames - qualityStart[0];
      if (total < 55) return;
      checked = true;
      if ((q.droppedVideoFrames - qualityStart[1]) / total > .20) fail(v);
    });
    v.addEventListener('error', () => fail(v));
    for (const [file, type] of choices) {
      const s = document.createElement('source'); s.type = type;
      s.src = new URL('../video/' + file, img.src).href;
      if (file === choices.at(-1)[0]) s.addEventListener('error', () => fail(v));
      v.append(s);
    }
    bg.append(v);
  }
  function sync() {
    if (!eligible()) { if (video) discard(); return; }
    if (failed || document.hidden) { if (video) pause(video); return; }
    if (!video && near) mount();
    const v = video;
    if (!v) return;
    if (!inView) { pause(v); return; }
    if (pending || !v.paused) return;
    pending = true;
    const run = ++playRun;
    watch = setTimeout(() => { if (run === playRun) fail(v); }, 8000);
    v.play().catch(error => {
      if (video !== v || run !== playRun) return;
      pending = false;
      if (error?.name === 'AbortError' && (!inView || document.hidden || !eligible())) { stopWatch(); return; }
      fail(v);
    });
  }
  new IntersectionObserver(([entry]) => { near = entry.isIntersecting; sync(); }, {rootMargin:'600px 0px'}).observe(bg);
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting && entry.intersectionRatio > 0; sync(); }).observe(bg);
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class','data-perf']});
  [wide,less,smallTouch].forEach(m => m.addEventListener('change',sync));
  net?.addEventListener?.('change',sync);
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('click', event => {
    const button = event.target.closest?.('[data-perf-switch] [data-perf-set]');
    if (!button) return;
    // The global preference applies on reload; turning this background off is immediate.
    wantMotion = button.dataset.perfSet !== '1'; sync();
  });
})();
