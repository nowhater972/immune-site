'use strict';

const isEn = document.documentElement.lang === 'en';

function initNavigation() {
  const menu = document.querySelector('.mobile-menu');
  if (!menu) return;
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  window.addEventListener('pageshow', () => { menu.open = false; });
}

function initMotion() {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const cards = document.querySelectorAll('.arrive');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({target, isIntersecting}) => {
        if (!isIntersecting) return;
        target.classList.remove('pending');
        target.classList.add('shown');
        observer.unobserve(target);
      });
    }, {threshold: 0.08});
    cards.forEach(card => {
      if (card.getBoundingClientRect().top >= innerHeight && !motion.matches) card.classList.add('pending');
      observer.observe(card);
    });
  }

  const stage = document.querySelector('.cassette-stage');
  if (!stage) return;
  const tilt = stage.querySelector('.cassette-tilt');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  let frame = 0;
  function paint() {
    frame = 0;
    if (motion.matches) return;
    const rect = stage.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) return;
    const offset = Math.min(1, Math.max(0, window.scrollY / (stage.offsetHeight || 1)));
    tilt.style.setProperty('--shift', (offset * 20).toFixed(1) + 'px');
    tilt.style.setProperty('--scroll-turn', (-offset * 4).toFixed(1) + 'deg');
  }
  window.addEventListener('scroll', () => {
    if (!frame && !motion.matches) frame = requestAnimationFrame(paint);
  }, {passive: true});
  stage.addEventListener('pointermove', event => {
    if (motion.matches || !fine.matches) return;
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    tilt.style.setProperty('--tilt-x', (x * 9).toFixed(2) + 'deg');
    tilt.style.setProperty('--tilt-y', (-y * 7).toFixed(2) + 'deg');
  });
  stage.addEventListener('pointerleave', () => {
    tilt.style.removeProperty('--tilt-x');
    tilt.style.removeProperty('--tilt-y');
  });
  paint();
}

function initReport() {
  const list = document.querySelector('.report-tabs');
  if (!list) return;
  const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  panels.forEach((panel, i) => {
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tabs[i].id);
  });
  function select(index, focus) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute('aria-selected', String(active));
      panels[i].hidden = !active;
      panels[i].classList.toggle('activated', active);
    });
    if (focus) tabs[index].focus();
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i, false));
    tab.addEventListener('keydown', event => {
      const positions = {ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1};
      if (!(event.key in positions)) return;
      event.preventDefault();
      select(positions[event.key], true);
    });
  });
  list.hidden = false;
}

function initGuide() {
  const widget = document.querySelector('.guide-progress');
  if (!widget) return;
  const checks = Array.from(document.querySelectorAll('[data-guide]'));
  const meter = document.getElementById('progress');
  const label = document.getElementById('progress-text');
  const reset = document.getElementById('reset-guide');
  const key = 'rewind.guide.v1';
  let saved = [];
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(parsed)) saved = parsed;
  } catch { /* The checklist also works with browser storage disabled. */ }
  function update(persist) {
    const done = checks.filter(c => c.checked).map(c => c.dataset.guide);
    meter.value = done.length;
    label.textContent = done.length === checks.length ? (isEn ? 'Guide complete.' : 'Guide terminé.') : done.length + ' / ' + checks.length + (isEn ? ' steps completed' : ' étapes terminées');
    reset.hidden = !done.length;
    if (persist) {
      try { localStorage.setItem(key, JSON.stringify(done)); } catch { /* Session-only progress. */ }
    }
  }
  checks.forEach(c => {
    c.checked = saved.includes(c.dataset.guide);
    c.addEventListener('change', () => update(true));
  });
  reset.addEventListener('click', () => {
    checks.forEach(c => { c.checked = false; });
    update(true);
    checks[0].focus();
  });
  widget.hidden = false;
  update(false);
}

function initHelp() {
  const field = document.getElementById('search-help');
  if (!field) return;
  const groups = Array.from(document.querySelectorAll('.faq-group'));
  const empty = document.getElementById('no-results');
  const count = document.getElementById('search-count');
  const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function filter() {
    const terms = normalize(field.value.trim()).split(/\s+/).filter(Boolean);
    let matches = 0;
    for (const group of groups) {
      let visible = 0;
      const topic = group.querySelector('h2').textContent;
      for (const item of group.querySelectorAll('details')) {
        const content = normalize(topic + ' ' + item.textContent);
        item.hidden = !terms.every(term => content.includes(term));
        if (!item.hidden) visible++;
      }
      group.hidden = visible === 0;
      matches += visible;
    }
    empty.hidden = matches !== 0;
    count.textContent = terms.length ? (matches + (isEn ? (matches === 1 ? ' answer' : ' answers') : (matches > 1 ? ' réponses' : ' réponse'))) : '';
  }
  function openTarget() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target || (!target.matches('.faq-group, .faq-group details'))) return;
    field.value = '';
    filter();
    if (target.matches('details')) target.open = true;
    if (location.hash) target.scrollIntoView({block: 'start', behavior: 'instant'});
  }
  document.getElementById('clear-search').addEventListener('click', () => {
    field.value = '';
    filter();
    field.focus();
  });
  document.querySelectorAll('.help-layout aside a').forEach(link => link.addEventListener('click', () => {
    field.value = '';
    filter();
  }));
  field.addEventListener('input', filter);
  field.closest('.help-search').hidden = false;
  window.addEventListener('hashchange', openTarget);
  filter();
  openTarget();
}

function bindGateClose(dialog) {
  dialog.querySelector('.gate-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
}

// LootLabs renvoie les deux éditions vers /pret-beta.html. Seul le parcours
// Standard a besoin d'une redirection. Ne jamais mémoriser une URL externe.
const standardReturnKey = 'rewind.lootlabs.standardUntil';

function rememberDownload(service, beta) {
  try {
    if (service === 'LootLabs' && !beta) {
      sessionStorage.setItem(standardReturnKey, String(Date.now() + 30 * 60 * 1000));
    } else {
      sessionStorage.removeItem(standardReturnKey);
    }
  } catch { /* Le lien de secours reste disponible sur la page du ZIP. */ }
}

function handleDownloadReturn() {
  if (!document.body.classList.contains('page-pret')) return;
  let until;
  try {
    until = Number(sessionStorage.getItem(standardReturnKey));
    sessionStorage.removeItem(standardReturnKey);
  } catch { return; }
  if (until > Date.now() && document.querySelector('[data-beta-zip]')) {
    const lang = new URLSearchParams(location.search).get('lang');
    location.replace('/pret.html' + (lang === 'fr' || lang === 'en' ? '?lang=' + lang : ''));
  }
}

function downloadServices(links, beta) {
  const sources = [
    ['LootLabs', links.lootlabs],
    ['Linkvertise', beta ? links.linkvertiseBeta : links.linkvertise]
  ];
  return sources.map(([name, value]) => {
    const url = (value || '').trim();
    const wrongVersion = beta && name === 'Linkvertise' && url === links.linkvertise;
    return {name, url: !wrongVersion && /^https:\/\//.test(url) ? url : ''};
  });
}

function initGate() {
  const betaForm = document.querySelector('form.test-download');
  const triggers = betaForm ? [] : document.querySelectorAll('a[href="/Rewind-Setup.exe"]:not([data-direct]), a.nav-download');
  if ((!betaForm && !triggers.length) || !('HTMLDialogElement' in window)) return;

  const preview = new URLSearchParams(location.search).get('apercu') === '1';
  const services = downloadServices(window.REWIND_LIENS || {}, !!betaForm)
    .filter(service => service.url || preview);
  if (!services.length) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'gate';
  dialog.setAttribute('aria-labelledby', 'gate-title');
  dialog.setAttribute('aria-describedby', 'gate-info');
  dialog.innerHTML = '<button type="button" class="gate-close" aria-label="Fermer">×</button>' +
    '<h2 id="gate-title"></h2>' +
    '<p id="gate-info"></p>' +
    '<div class="gate-choices"></div>' +
    '<p class="gate-note"></p>';
  dialog.querySelector('h2').textContent = services.length > 1 ? 'Choisis ton lien.' : 'Avant de télécharger.';
  dialog.querySelector('#gate-info').textContent = betaForm
    ? 'La bêta est gratuite. Après la publicité, tu reviendras sur Rewind pour télécharger le ZIP.'
    : 'Rewind Standard est gratuit. Après la publicité, tu reviendras sur Rewind pour télécharger l’installateur.';
  dialog.querySelector('.gate-note').textContent = betaForm
    ? 'Le fichier officiel est un ZIP. N’installe aucun programme proposé par une publicité.'
    : 'L’installateur s’appelle Rewind-Setup.exe. N’installe aucun autre programme proposé par une publicité.';

  const choices = dialog.querySelector('.gate-choices');
  services.forEach(service => {
    const item = document.createElement(service.url ? 'a' : 'span');
    item.className = 'button button-main';
    if (service.url) {
      item.href = service.url;
      item.rel = 'noopener';
      item.textContent = (isEn ? 'Continue with ' : 'Continuer avec ') + service.name;
      item.addEventListener('click', event => {
        if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        rememberDownload(service.name, !!betaForm);
      });
    } else {
      item.textContent = service.name + (isEn ? ' — link coming soon' : ' : lien à ajouter');
      item.setAttribute('aria-disabled', 'true');
    }
    choices.append(item);
  });
  if (window.rewindTranslate) window.rewindTranslate(dialog);
  document.body.append(dialog);
  bindGateClose(dialog);
  if (betaForm) {
    // Le navigateur valide la case de l’étape 02 avant de déclencher submit.
    betaForm.addEventListener('submit', event => {
      event.preventDefault();
      dialog.showModal();
    });
    return;
  }
  triggers.forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
  }));
}

function initDownloads() {
  document.querySelectorAll('a[download]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const area = link.closest('.hero-copy, .download-copy, .install-actions');
      if (!area || area.querySelector('.download-receipt')) return;
      const receipt = document.createElement('div');
      receipt.className = 'download-receipt';
      const message = document.createElement('p');
      message.setAttribute('role', 'status');
      const guide = document.createElement('a');
      guide.href = '/guide.html#installation';
      guide.textContent = (isEn ? 'Open the installation guide ↗' : 'Ouvrir le guide d’installation ↗');
      receipt.append(message, guide);
      area.append(receipt);
      message.textContent = (isEn ? 'Download requested. Open Rewind-Setup.exe on your PC.' : 'Téléchargement demandé. Sur ton PC, ouvre Rewind-Setup.exe.');
    });
  });
}

function initCopy() {
  const share = document.querySelector('.share-link');
  if (!share) return;
  const output = document.getElementById('copy-status');
  share.hidden = false;
  document.getElementById('copy-link').addEventListener('click', async () => {
    const url = new URL('/telecharger.html', location.href).href;
    try {
      await navigator.clipboard.writeText(url);
      output.textContent = (isEn ? 'Download link copied.' : 'Lien du téléchargement copié.');
    } catch {
      const link = document.createElement('a');
      link.href = url;
      link.textContent = url;
      output.replaceChildren((isEn ? 'Copy this link — ' : 'Lien à copier : '), link);
    }
  });
}

handleDownloadReturn();
initNavigation();
initMotion();
initReport();
initGuide();
initHelp();
initGate();
initDownloads();
initCopy();
