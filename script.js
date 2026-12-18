'use strict';
const config = window.TACIT_CONFIG;
const title = 'TACIT: Tactile Contact Supervision for Spatial Attention in Dexterous Manipulation';
const svgNS = 'http://www.w3.org/2000/svg';
const createIcon = name => {
  const icon = document.createElementNS(svgNS, 'svg');
  const use = document.createElementNS(svgNS, 'use');
  icon.classList.add('ui-icon');
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('focusable', 'false');
  use.setAttribute('href', `#icon-${name}`);
  icon.append(use);
  return icon;
};
if (config.showAuthors) {
  const block = document.querySelector('#author-block');
  const names = document.createElement('ul');
  names.className = 'author-list';
  names.setAttribute('aria-label', 'Authors');
  const linkOrText = entry => {
    const { name, href } = typeof entry === 'string' ? { name: entry } : entry;
    if (!href) return document.createTextNode(name);
    const link = document.createElement('a');
    link.href = href; link.textContent = name; link.target = '_blank'; link.rel = 'noopener';
    return link;
  };
  for (const entry of config.authors) {
    const author = document.createElement('li');
    author.append(linkOrText(entry));
    names.append(author);
  }
  const affiliation = document.createElement('p');
  affiliation.className = 'affiliation';
  affiliation.append(linkOrText(config.affiliation));
  block.append(names, affiliation);
  block.hidden = false;
}
if (config.showPublicationStatus && config.publicationStatus) {
  const status = document.querySelector('#publication-status');
  status.textContent = config.publicationStatus;
  status.hidden = false;
}
for (const [key, resource] of Object.entries(config.links)) {
  const enabled = resource.enabled && resource.href;
  const link = document.createElement(enabled ? 'a' : 'button');
  link.className = 'resource-link';
  link.dataset.resource = key;
  const label = document.createElement('span');
  label.textContent = resource.label;
  link.append(createIcon(resource.icon), label);
  if (enabled) {
    link.href = resource.href;
    if (resource.external) {
      link.target = '_blank';
      link.rel = 'noopener';
    }
  }
  else { link.type = 'button'; link.disabled = true; }
  document.querySelector('#resource-links').append(link);
}
// The displayed citation follows the author visibility setting.
const authorField = config.showAuthors ? `  author = {${config.authors.map(entry => typeof entry === 'string' ? entry : entry.name).map(name => {
  const parts = name.split(' '); const last = parts.pop(); return `${last}, ${parts.join(' ')}`;
}).join(' and ')}},\n` : '';
const bibtex = `@misc{lai${config.citationYear}tacit,\n  title = {{${title}}},\n${authorField}  year = {${config.citationYear}},\n  eprint = {${config.arxivId}},\n  archivePrefix = {arXiv},\n  primaryClass = {${config.arxivClass}},\n  url = {https://arxiv.org/abs/${config.arxivId}}\n}`;
document.querySelector('#bibtex').textContent = bibtex;
document.querySelector('#copy-citation').addEventListener('click', async () => {
  const status = document.querySelector('#copy-status');
  try { await navigator.clipboard.writeText(bibtex); status.textContent = 'BibTeX copied.'; }
  catch {
    const range = document.createRange(); range.selectNodeContents(document.querySelector('#bibtex'));
    const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
    status.textContent = 'Citation selected. Use your browser’s Copy command.';
  }
});
const videoTitles = { TACIT_Video: 'TACIT full paper video' };
for (const figure of document.querySelectorAll('[data-video]')) {
  const name = figure.dataset.video;
  const shell = figure.querySelector('.video-shell');
  const video = document.createElement('video');
  video.controls = true; video.playsInline = true; video.preload = 'none';
  video.setAttribute('aria-label', videoTitles[name] || name); video.setAttribute('playsinline', '');
  video.hidden = true;
  const start = document.createElement('button');
  start.type = 'button'; start.className = 'video-start';
  start.setAttribute('aria-label', `Play ${videoTitles[name] || name}`);
  const poster = document.createElement('img');
  poster.src = `assets/posters/${name}.jpg`; poster.alt = ''; poster.loading = 'lazy'; poster.width = 960; poster.height = 540;
  const label = document.createElement('span'); label.className = 'play-label';
  label.append(createIcon('play'), document.createTextNode('Play video'));
  start.append(poster, label); shell.append(video, start);
  const error = document.createElement('p'); error.className = 'video-error'; error.hidden = true;
  error.append('Video could not play. ');
  const direct = document.createElement('a'); direct.href = `assets/videos/${name}.mp4`; direct.textContent = 'Open the MP4 file';
  error.append(direct); shell.append(error);
  video.addEventListener('error', () => { error.hidden = false; });
  start.addEventListener('click', async () => {
    video.src = `assets/videos/${name}.mp4`; video.hidden = false; start.hidden = true; video.focus();
    try { await video.play(); } catch { /* controls allow retry */ }
  }, { once: true });
}

/* ---------- motion ---------- */
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const header = document.querySelector('[data-header]');
const navLinks = [...document.querySelectorAll('.nav-links a')];
const onScroll = () => {
  header.classList.toggle('scrolled', window.scrollY > 40);
  let current = null;
  for (const link of navLinks) {
    const target = document.querySelector(link.getAttribute('href'));
    if (target && target.getBoundingClientRect().top < 140) current = link;
  }
  navLinks.forEach(link => link.classList.toggle('active', link === current));
};
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

const revealer = new IntersectionObserver(entries => {
  for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('in'); revealer.unobserve(entry.target); }
}, { threshold: .18 });
document.querySelectorAll('.reveal').forEach(el => revealer.observe(el));

// Muted looping clips: load near the viewport, play only while visible.
// Some phones (iOS Low Power Mode, in-app browsers) refuse autoplay; such clips
// start on the first tap or key press instead.
const ensureSrc = video => { if (!video.getAttribute('src') && video.dataset.src) video.src = video.dataset.src; };
const visibleClips = new Set();
const blockedClips = new Set();
const tryPlay = video => video.play().then(() => blockedClips.delete(video)).catch(error => {
  if (error && error.name === 'NotAllowedError') blockedClips.add(video);
});
const retryBlocked = () => blockedClips.forEach(video => { if (visibleClips.has(video)) tryPlay(video); });
['touchend', 'pointerdown', 'keydown'].forEach(type => window.addEventListener(type, retryBlocked, { passive: true }));
const autoplay = new IntersectionObserver(entries => {
  for (const { target: video, isIntersecting } of entries) {
    if (isIntersecting) { visibleClips.add(video); ensureSrc(video); if (!reduceMotion) tryPlay(video); }
    else { visibleClips.delete(video); video.pause(); }
  }
}, { rootMargin: '200px 0px', threshold: .2 });
document.querySelectorAll('video[data-autoplay]').forEach(video => {
  video.muted = true;
  if (reduceMotion) video.controls = true;
  autoplay.observe(video);
});

// Task comparison tabs.
const compareVideo = document.querySelector('.compare-video');
document.querySelectorAll('[data-compare]').forEach(button => button.addEventListener('click', () => {
  const task = button.dataset.compare;
  document.querySelectorAll('[data-compare]').forEach(b => b.setAttribute('aria-selected', String(b === button)));
  compareVideo.dataset.src = `assets/story/video/${task}_compare.mp4`;
  compareVideo.poster = `assets/story/video/${task}_compare.jpg`;
  compareVideo.src = compareVideo.dataset.src;
  compareVideo.setAttribute('aria-label', `${task === 'ball' ? 'Ball placement' : 'Peg insertion'}: A2 and TACIT rollouts side by side`);
  twin.poster = compareVideo.poster;
  applyStack();
  if (!reduceMotion) tryPlay(compareVideo);
}));

// Narrow screens: the side-by-side clip is shown as two stacked halves.
// A muted twin of the same file shows the TACIT half and follows the main clip.
const twin = document.querySelector('.compare-twin');
const stacked = window.matchMedia('(max-width: 560px)');
const applyStack = () => {
  compareVideo.controls = !stacked.matches;
  if (stacked.matches) {
    if (twin.getAttribute('src') !== compareVideo.dataset.src) twin.src = compareVideo.dataset.src;
    if (!compareVideo.paused) { twin.currentTime = compareVideo.currentTime; twin.play().catch(() => {}); }
  } else if (twin.getAttribute('src')) { twin.pause(); twin.removeAttribute('src'); twin.load(); }
};
compareVideo.addEventListener('play', () => { if (stacked.matches) { applyStack(); twin.currentTime = compareVideo.currentTime; twin.play().catch(() => {}); } });
compareVideo.addEventListener('pause', () => twin.pause());
compareVideo.addEventListener('timeupdate', () => {
  if (stacked.matches && !twin.seeking && Math.abs(twin.currentTime - compareVideo.currentTime) > .2) twin.currentTime = compareVideo.currentTime;
});
document.querySelector('.compare-frame').addEventListener('click', () => {
  if (!stacked.matches) return;
  if (compareVideo.paused) { ensureSrc(compareVideo); tryPlay(compareVideo); } else compareVideo.pause();
});
stacked.addEventListener('change', applyStack);
applyStack();

// Scrollytelling: the step in the middle of the viewport drives the stage.
const stage = document.querySelector('.stage');
const steps = [...document.querySelectorAll('.step')];
const stageVideo = document.querySelector('[data-scrolly-video]');
const setStep = n => {
  stage.dataset.step = n;
  steps.forEach(step => step.classList.toggle('active', step.dataset.step === n));
  if (n === '4') { ensureSrc(stageVideo); if (!reduceMotion) stageVideo.play().catch(() => {}); }
  else stageVideo.pause();
};
// The active step is the one whose text sits nearest the middle of the part of
// the screen where text is readable: below the sticky figure on phones, below
// the header on wide screens.
const stageWrap = document.querySelector('.stage-wrap');
const narrow = window.matchMedia('(max-width: 960px)');
const headerHeight = 64;
let readTop = headerHeight;
const measureStage = () => {
  readTop = getComputedStyle(stageWrap).position === 'sticky' ? headerHeight + stageWrap.offsetHeight : headerHeight;
  document.documentElement.style.setProperty('--read-h', `${Math.max(180, window.innerHeight - readTop)}px`);
};
const pickStep = () => {
  const focus = readTop + (window.innerHeight - readTop) * .45;
  let best = steps[0]; let bestDistance = Infinity;
  for (const step of steps) {
    const top = step.querySelector('h3').getBoundingClientRect().top;
    const bottom = step.querySelector('p').getBoundingClientRect().bottom;
    const distance = Math.abs((top + bottom) / 2 - focus);
    if (distance < bestDistance) { bestDistance = distance; best = step; }
  }
  if (best.dataset.step !== stage.dataset.step || !best.classList.contains('active')) setStep(best.dataset.step);
};
let stepFrame = 0;
const queueStep = () => { if (!stepFrame) stepFrame = requestAnimationFrame(() => { stepFrame = 0; pickStep(); }); };
window.addEventListener('scroll', queueStep, { passive: true });
window.addEventListener('resize', () => { measureStage(); queueStep(); });
narrow.addEventListener('change', () => { measureStage(); queueStep(); });
document.fonts?.ready.then(() => { measureStage(); queueStep(); });
measureStage();
setStep('1');
pickStep();

// Architecture: inference first, then the training path joins.
const arch = document.querySelector('[data-arch]');
const archNote = arch.querySelector('[data-mode-note]');
const notes = {
  infer: 'Inference: the head predicts attention from the current camera points. No contact label is used.',
  train: 'Training: recorded contact becomes a 3D Gaussian target on the camera points and supervises the attention head with a pointwise BCE loss, next to the diffusion loss.'
};
let archTouched = false;
const setMode = mode => {
  arch.classList.toggle('train', mode === 'train');
  arch.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === mode)));
  archNote.textContent = notes[mode];
};
arch.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { archTouched = true; setMode(b.dataset.mode); }));
new IntersectionObserver((entries, obs) => {
  if (entries.some(e => e.isIntersecting)) {
    obs.disconnect();
    setTimeout(() => { if (!archTouched) setMode('train'); }, reduceMotion ? 0 : 3200);
  }
}, { threshold: .45 }).observe(arch);

// Task cards: five key frames cycle while a card is visible.
const timers = new Map();
const taskObserver = new IntersectionObserver(entries => {
  for (const { target: card, isIntersecting } of entries) {
    clearInterval(timers.get(card));
    if (isIntersecting && !reduceMotion) timers.set(card, setInterval(() => card.advance(), 1100));
  }
}, { threshold: .35 });
for (const card of document.querySelectorAll('[data-task]')) {
  const name = card.dataset.task;
  const imgs = [1, 2, 3, 4, 5].map(i => {
    const img = document.createElement('img');
    img.src = `assets/story/tasks/${name}${i}.webp`; img.alt = i === 1 ? `${card.dataset.label}: key frames of a successful rollout` : '';
    img.loading = 'lazy'; card.append(img); return img;
  });
  const n = document.createElement('span'); n.className = 'task-n';
  const meta = document.createElement('div'); meta.className = 'task-meta';
  const h = document.createElement('h3'); h.textContent = card.dataset.label;
  const dots = document.createElement('div'); dots.className = 'task-dots';
  const ticks = imgs.map(() => { const t = document.createElement('i'); dots.append(t); return t; });
  meta.append(h, dots); card.append(n, meta);
  let k = 0;
  card.advance = (to = (k + 1) % 5) => {
    k = to; imgs.forEach((img, i) => img.classList.toggle('on', i === k));
    ticks.forEach((t, i) => t.classList.toggle('on', i <= k)); n.textContent = k + 1;
  };
  card.advance(0);
  card.addEventListener('click', () => card.advance());
  taskObserver.observe(card);
}

// Three-seed controls as dot plots.
const seedData = [
  { title: 'Real ball placement', sub: 'Trials that reached the ball, out of 30 per seed', max: 30,
    rows: [['A2', [4, 10, 9], '#8a94a3'], ['A2.5 · head only', [6, 4, 3], '#b9c0ca'], ['TACIT-contact', [29, 21, 27], '#e2702a'], ['TACIT', [30, 27, 26], '#5b3aa8', true]] },
  { title: 'Simulated peg insertion', sub: 'Rollouts in which the peg moved, out of 81 per seed', max: 81,
    rows: [['A2', [47, 28, 27], '#8a94a3'], ['A2.5 · head only', [33, 35, 59], '#b9c0ca'], ['TACIT-contact', [71, 81, 81], '#e2702a'], ['TACIT', [80, 77, 81], '#5b3aa8', true]] }
];
const seedGrid = document.querySelector('[data-seeds]');
for (const panel of seedData) {
  const card = document.createElement('article'); card.className = 'seed-card';
  card.innerHTML = `<h3>${panel.title}</h3><p class="sub-t">${panel.sub}</p>`;
  for (const [name, vals, color, ours] of panel.rows) {
    const row = document.createElement('div'); row.className = `seed-row${ours ? ' ours' : ''}`;
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    row.innerHTML = `<span class="name">${name}</span><span class="track"><span class="bar" style="background:${color}33" data-w="${100 * mean / panel.max}"></span>${vals.map(v => `<span class="pt" style="background:${color}" data-l="${100 * v / panel.max}"></span>`).join('')}</span><span class="val">${vals.join(' · ')}</span>`;
    card.append(row);
  }
  seedGrid.append(card);
}
new IntersectionObserver((entries, obs) => {
  if (!entries.some(e => e.isIntersecting)) return;
  obs.disconnect(); seedGrid.classList.add('in');
  seedGrid.querySelectorAll('.bar').forEach(bar => { bar.style.width = `${bar.dataset.w}%`; });
  seedGrid.querySelectorAll('.pt').forEach(pt => { pt.style.left = `${pt.dataset.l}%`; });
}, { threshold: .3 }).observe(seedGrid);
