'use strict';
const $ = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s));
const icon = (name) => '<svg aria-hidden="true"><use href="#' + name + '"></use></svg>';
const pad = (n) => String(n).padStart(2, '0');
const mobile = matchMedia('(max-width:760px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mail = (w) =>
  'mailto:k.vakhrushev@gmail.com?subject=' +
  encodeURIComponent('Картина «' + w.name + '»') +
  '&body=' +
  encodeURIComponent(
    'Здравствуйте, Константин!\n\nМеня заинтересовала картина «' +
      w.name +
      '» (' +
      w.year +
      '). Подскажите, пожалуйста, она ещё в наличии?',
  );
const series = all('.series');
const works = all('.card').map((card) => {
  const image = card.querySelector('.frame img');
  const meta = card.querySelector('.meta').textContent.trim();
  const work = {
    id: card.dataset.work,
    src: card.dataset.full || image.getAttribute('src'),
    moulding: image.dataset.moulding,
    source: card.dataset.source,
    name: image.alt,
    meta,
    year: meta.slice(-4),
    price: card.querySelector('strong').textContent,
    series: card.closest('.series'),
  };
  card.querySelector('.buyline a').href = mail(work);
  return work;
});
function connectWork(button, id) {
  const index = works.findIndex((work) => work.id === id);
  button.onclick = (event) => openWork(index, event);
}
all('.trio button').forEach((button) => connectWork(button, button.dataset.work));
all('.card button').forEach((button) => connectWork(button, button.closest('.card').dataset.work));

// Фильтры на широком экране и прокрутка серий на телефонах
const expand = $('#expand');
const extra = series.filter(section => section.id);
const extraCount = extra.reduce((n, section) => n + section.querySelectorAll('.card').length, 0);
let expanded = extra.some(section => '#' + section.id === location.hash);
function filter(active) {
  all('.filters button').forEach((button, i) => button.setAttribute('aria-pressed', i === active));
  series.forEach((section, i) => {
    section.hidden = active ? active !== i + 1 : !expanded && extra.includes(section);
  });
  expand.hidden = active !== 0;
  expand.setAttribute('aria-expanded', expanded);
  expand.querySelector('span').textContent = expanded ? 'Свернуть' : 'Показать ещё ' + extraCount + ' работ';
}
expand.onclick = () => {
  expanded = !expanded;
  filter(0);
  const start = extra[0];
  if (expanded) start.querySelector('.frame').focus({ preventScroll: true });
  else if (extra.some(section => '#' + section.id === location.hash)) history.replaceState(null, '', '#works');
  (expanded ? start : expand).scrollIntoView({ block: expanded ? 'start' : 'center', behavior: reduced.matches ? 'instant' : 'smooth' });
};
const labels = ['Все', ...series.map((section) => section.getAttribute('aria-label'))];
labels.forEach((name, i) => {
  const button = document.createElement('button');
  button.textContent = name;
  if (i === 0) {
    const count = document.createElement('sup');
    count.textContent = works.length;
    button.append(count);
    button.setAttribute('aria-label', 'Все работы, ' + works.length);
  }
  button.onclick = () => filter(i);
  $('.filters').append(button);
});
filter(0);
mobile.addEventListener('change', () => filter(0));
series.forEach((section) => {
  const row = section.querySelector('.grid');
  const [prev, next] = section.querySelectorAll('.striphead button');
  const counter = section.querySelector('.counter');
  const count = row.children.length;
  const step = () => (count > 1 ? row.children[1].offsetLeft - row.children[0].offsetLeft : 0);
  const pos = () => Math.min(count - 1, Math.max(0, Math.round(row.scrollLeft / (step() || 1))));
  function update() {
    const n = pos();
    const label = n + 1 + ' / ' + count;
    if (counter.textContent !== label) counter.textContent = label;
    prev.disabled = n === 0;
    next.disabled = n === count - 1;
  }
  const scroll = (d) =>
    row.scrollTo({ left: (pos() + d) * step(), behavior: reduced.matches ? 'instant' : 'smooth' });
  prev.onclick = () => scroll(-1);
  next.onclick = () => scroll(1);
  row.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
});

// Просмотр картины
function swipe(el, cb) {
  let origin = null;
  el.addEventListener(
    'touchstart',
    (e) => {
      origin = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  el.addEventListener(
    'touchend',
    (e) => {
      if (!origin) return;
      const dx = e.changedTouches[0].clientX - origin.clientX,
        dy = e.changedTouches[0].clientY - origin.clientY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > 1.6 * Math.abs(dy)) cb(dx < 0 ? 1 : -1);
      origin = null;
    },
    { passive: true },
  );
}
const dialog = $('#viewer'),
  canvas = $('.canvas'),
  painting = $('#painting'),
  zoom = $('#magnify');
let current = 0,
  trigger = null,
  beforeHash = '',
  pushed = false;
let openedByPointer = false;
let selection = works;
let big = false,
  x = 0,
  y = 0,
  drag = null,
  ignoreClick = false;
function pan(nx, ny) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    r = painting.naturalWidth / painting.naturalHeight || 1;
  const framed = painting.hasAttribute('data-moulding');
  const width = framed ? painting.offsetWidth : Math.min(painting.clientWidth, painting.clientHeight * r);
  const height = framed ? painting.offsetHeight : Math.min(painting.clientHeight, painting.clientWidth / r);
  const maxX = Math.max(0, (width * 2.25 - w) / 2);
  const maxY = Math.max(0, (height * 2.25 - h) / 2);
  x = Math.max(-maxX, Math.min(nx, maxX));
  y = Math.max(-maxY, Math.min(ny, maxY));
  canvas.style.setProperty('--x', x + 'px');
  canvas.style.setProperty('--y', y + 'px');
}
function scale(on, e) {
  big = on;
  canvas.classList.toggle('large', on);
  zoom.innerHTML = icon(on ? 'less' : 'zoom');
  zoom.setAttribute('aria-label', on ? 'Вернуть исходный масштаб' : 'Приблизить картину');
  const rect = canvas.getBoundingClientRect();
  if (on && e)
    pan((rect.left + rect.width / 2 - e.clientX) * 1.25, (rect.top + rect.height / 2 - e.clientY) * 1.25);
  else pan(0, 0);
}
zoom.onclick = () => scale(!big);
canvas.onpointerdown = (e) => {
  ignoreClick = false;
  if (!big) return;
  drag = [e.clientX - x, e.clientY - y, e.clientX, e.clientY];
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (!drag) return;
  if (Math.hypot(e.clientX - drag[2], e.clientY - drag[3]) > 5) ignoreClick = true;
  pan(e.clientX - drag[0], e.clientY - drag[1]);
};
canvas.onpointerup = canvas.onpointercancel = () => (drag = null);
canvas.onclick = (e) => {
  if (ignoreClick || e.target !== canvas) return;
  const r = painting.getBoundingClientRect(),
    ratio = painting.hasAttribute('data-moulding') ? r.width / r.height : painting.naturalWidth / painting.naturalHeight || 1;
  if (
    !big &&
    (Math.abs(e.clientX - r.left - r.width / 2) > Math.min(r.width, r.height * ratio) / 2 ||
      Math.abs(e.clientY - r.top - r.height / 2) > Math.min(r.height, r.width / ratio) / 2)
  )
    closeWork();
  else scale(!big, e);
};
swipe(canvas, (d) => {
  if (!big) {
    ignoreClick = true;
    move(d);
  }
});
painting.onerror = () => {
  $('.retry').hidden = false;
  zoom.disabled = true;
};
painting.onload = () => {
  $('.retry').hidden = true;
  zoom.disabled = false;
};
$('.retry').onclick = () => {
  painting.src = works[current].src;
};
function render(i) {
  current = i;
  const w = works[i];
  scale(false);
  painting.alt = w.name;
  if (w.moulding) painting.dataset.moulding = w.moulding;
  else delete painting.dataset.moulding;
  $('#source').hidden = !w.source;
  if (w.source) $('#source').href = w.source;
  else $('#source').removeAttribute('href');
  painting.src = w.src;
  $('#title').textContent = w.name;
  $('.panel .meta').textContent = w.meta;
  $('.price').textContent = w.price;
  $('#position').textContent = pad(selection.indexOf(w) + 1) + ' / ' + pad(selection.length);
  $('#inquire').href = mail(w);
  $('.contact-mail').href = mail(w);
  $('.note').textContent = '';
  $('.share input').hidden = true;
  if (!dialog.open) {
    dialog.showModal();
    // Стрелки листают картины. Первый Tab переводит фокус на крестик.
    dialog.focus({ preventScroll: true });
  }
  $('.viewer').scrollTop = 0;
}
const route = (i) => '#painting-' + works[i].id;
function openWork(i, event) {
  trigger = event.currentTarget;
  const group = trigger.closest('.series');
  selection =
    group && series.filter((section) => !section.hidden).length === 1
      ? works.filter((work) => work.series === group)
      : works;
  beforeHash = location.hash;
  openedByPointer = event.detail > 0;
  try {
    history.pushState(null, '', route(i));
    pushed = true;
  } catch {
    pushed = false;
  }
  render(i);
}
function move(d) {
  const position = selection.indexOf(works[current]);
  const next = selection[(position + d + selection.length) % selection.length];
  const i = works.indexOf(next);
  try {
    history.replaceState(null, '', route(i));
  } catch {}
  render(i);
}
function hide() {
  const target = trigger?.isConnected ? trigger : $('.logo');
  // Keep the tab position, but don't draw a keyboard ring after a click or tap.
  if (openedByPointer) {
    target.classList.add('pointer-return');
    target.addEventListener('blur', () => target.classList.remove('pointer-return'), { once: true });
  }
  dialog.close();
  target.focus({ preventScroll: true });
  trigger = null;
  openedByPointer = false;
  pushed = false;
  selection = works;
}
function closeWork() {
  if (pushed) {
    history.back();
    return;
  }
  try {
    history.replaceState(null, '', location.pathname + location.search + beforeHash);
  } catch {}
  hide();
}
function sync() {
  const section = extra.find(s => '#' + s.id === location.hash);
  if (section && section.hidden) {
    expanded = true;
    filter(0);
    section.scrollIntoView();
  }
  const i = works.findIndex((_, index) => route(index) === location.hash);
  if (i !== -1) render(i);
  else if (dialog.open) hide();
}
window.addEventListener('hashchange', sync);
dialog.oncancel = (e) => {
  e.preventDefault();
  closeWork();
};
$('#close').onclick = closeWork;
$('#before').onclick = () => move(-1);
$('#after').onclick = () => move(1);
dialog.onkeydown = (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    move(e.key === 'ArrowRight' ? 1 : -1);
  }
};
$('#copy').onclick = async () => {
  const address = location.href.split('#')[0] + route(current);
  const field = $('.share input');
  try {
    await navigator.clipboard.writeText(address);
    $('.note').textContent = 'Ссылка скопирована';
  } catch {
    field.value = address;
    field.hidden = false;
    field.select();
    $('.note').textContent = 'Скопируйте выделенную ссылку';
  }
};
sync();
