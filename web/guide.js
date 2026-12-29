'use strict';

(() => {
  const guide = document.querySelector('.walkthrough');
  const tracks = [...guide.querySelectorAll('.path')];
  const picks = [...guide.querySelectorAll('[data-version]')];
  const english = document.documentElement.lang === 'en';
  const viewer = document.querySelector('.viewer');
  const pan = viewer.querySelector('.pan');
  const full = pan.querySelector('img');
  const zoom = viewer.querySelector('.zoom');

  // Le guide ne transmet aucune donnée et ne valide jamais le test à la place du client.
  for (const track of tracks) {
    const beta = track.dataset.path === 'beta';
    const key = beta ? 'rewind.guide.beta78.v1' : 'rewind.guide.v1';
    const boxes = [...track.querySelectorAll('[data-guide]')];
    const steps = [...track.querySelectorAll('.step-nav a')];
    const meter = track.querySelector('.completion');
    let saved = [];
    try {
      const stored = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(stored)) saved = stored;
    } catch { /* Les coches restent utilisables sans stockage. */ }
    function update(save) {
      const done = boxes.filter(c => c.checked).map(c => c.dataset.guide);
      steps.forEach((s,i) => {
        s.classList.toggle('checked', boxes[i].checked);
        const desc = boxes[i].checked ? (english ? ', checked' : ', cochée') : '';
        s.setAttribute('aria-label', (i+1) + '. ' + s.querySelector('b').textContent + desc);
      });
      meter.hidden = done.length === 0;
      meter.querySelector('[role=status]').textContent = (english ? 'Checked ' : 'Étapes cochées ') +
        done.length + ' / ' + steps.length;
      if (save) {
        try { localStorage.setItem(key,JSON.stringify(done)); } catch {}
      }
    }
    boxes.forEach(c => {
      c.checked = saved.includes(c.dataset.guide);
      c.addEventListener('change', () => update(true));
    });
    track.querySelector('.reset-progress').addEventListener('click', () => {
      boxes.forEach(c => { c.checked = false; });
      update(true);
      track.querySelector('article:not([hidden]) input').focus();
    });
    update(false);
    if (beta && english) {
      for (const link of track.querySelectorAll('[data-view]')) {
        const image = link.querySelector('img');
        link.href = link.getAttribute('href').replace(/-fr\.png$/, '-en.png');
        if (image) image.src = link.href;
      }
    }
  }

  function current(link,on,value) {
    if (on) link.setAttribute('aria-current',value);
    else link.removeAttribute('aria-current');
  }
  function show(hash,focus) {
    // Conserve les anciennes ancres provenant de la page d'accueil et du téléchargement.
    const dest = document.getElementById(hash.slice(1))?.closest('.path article');
    const page = dest || guide.querySelector('article');
    const track = page.closest('.path');
    for (const t of tracks) t.hidden = t !== track;
    for (const v of picks) current(v,v.dataset.version === track.dataset.path,'page');
    for (const item of track.querySelectorAll('article')) item.hidden = item !== page;
    for (const s of track.querySelectorAll('.step-nav a')) current(s,s.hash === '#' + page.id,'step');
    if (focus) {
      page.querySelector('h3').focus({preventScroll:true});
      if (track.getBoundingClientRect().top < document.querySelector('.site-header').offsetHeight)
        track.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  guide.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    if (link.hash !== location.hash) {
      try { history.pushState(null,'',link.hash); }
      catch { location.hash = link.hash; }
    }
    show(link.hash,true);
  });
  window.addEventListener('hashchange', () => {
    if (location.hash !== '#contenu') show(location.hash,false);
  });
  show(location.hash,false);
  guide.classList.add('ready');

  // Le zoom affiche les pixels de la capture. Un glissement ou les flèches permettent de la lire sur téléphone.
  function scale(on) {
    pan.classList.toggle('zoomed',on);
    zoom.setAttribute('aria-pressed',String(on));
    pan.scrollTop = pan.scrollLeft = 0;
  }
  for (const link of guide.querySelectorAll('[data-view]')) {
    link.addEventListener('click', e => {
      if (!viewer.showModal || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault();
      viewer.querySelector('b').textContent = link.closest('article')?.querySelector('h3').textContent || link.textContent.trim();
      full.alt = link.querySelector('img')?.alt || link.textContent;
      full.src = link.href;
      viewer.showModal();
      scale(false);
    });
  }
  zoom.addEventListener('click', () => scale(!pan.classList.contains('zoomed')));
  full.addEventListener('click', e => {
    const rect = full.getBoundingClientRect();
    const x = (e.clientX-rect.left)/rect.width, y = (e.clientY-rect.top)/rect.height;
    const enlarge = !pan.classList.contains('zoomed');
    scale(enlarge);
    if (enlarge) {
      pan.scrollLeft = x*full.width - pan.clientWidth/2;
      pan.scrollTop = y*full.height - pan.clientHeight/2;
    }
  });
  viewer.querySelector('.close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
})();
