(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const make = (tag, cls, content) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (content != null) node.textContent = content;
    return node;
  };
  const shapes = {
    globe:'<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c-5.3 5-5.3 14 0 19 5.3-5 5.3-14 0-19Z"/>',
    down:'<path d="m6 9 6 6 6-6"/>',
    up:'<path d="M12 20V4m-7 7 7-7 7 7"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    ext:'<path d="M6 18 18 6M6 6h12v12"/>',
    history:'<path d="M3 5v5h5m-4.8-.5A9 9 0 1 1 4 16M12 7v5l3 2"/>',
    menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
    pad:'<path d="M7.5 5.5h9c2.4 0 3.6 1.7 4.3 4.5l1.5 6.8c.5 2.9-2.5 4-4.3 2l-2.5-3h-7l-2.5 3c-1.8 2-4.8.9-4.3-2L3.2 10c.7-2.8 1.9-4.5 4.3-4.5ZM6 10.7h4M8 8.7v4M15 11.6h.1M17.5 9.5h.1"/>',
    folder:'<path d="M3 17.5V6a2 2 0 0 1 2-2h4l2.5 3H19a2 2 0 0 1 2 2v2M5 20h13a2 2 0 0 0 2-1.5l2-6a1.2 1.2 0 0 0-1.1-1.5H7.2a2 2 0 0 0-1.9 1.4l-2.1 5.1A1.8 1.8 0 0 0 5 20Z"/>',
    eye:'<path d="M1.5 12s4-7.5 10.5-7.5S22.5 12 22.5 12 18.5 19.5 12 19.5 1.5 12 1.5 12Z"/><circle cx="12" cy="12" r="3.25"/>',
    shield:'<path d="M12 2.2 20 5v6.2C20 16 17 20 12 22 7 20 4 16 4 11.2V5Z"/><path d="m8.5 11.7 2.4 2.5 4.9-5"/>',
    pulse:'<path d="M2 12h4.5l3.3-9 4.1 18 3.3-9H22"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-4"/>',
    scan:'<path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3M2 12h20"/>',
    wrench:'<path d="M13.5 5a5 5 0 0 0-.9 5l-9.5 9.5a1.7 1.7 0 0 0 2.4 2.4l9.5-9.5A5.6 5.6 0 0 0 22 5.6l-3.8 3.8-3.5-3.5 3.7-3.7A5.3 5.3 0 0 0 13.5 5Z"/>',
    plus:'<path d="M4 12h16M12 4v16"/>',
    bookmark:'<path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.5L5 21Z"/>',
    x:'<path d="m5 5 14 14M19 5 5 19"/>',
    moved:'<path d="M10.4 4c.7-1.3 2.5-1.3 3.2 0l8 14a1.8 1.8 0 0 1-1.6 2.7H4A1.8 1.8 0 0 1 2.4 18Z M12 9v4.5M12 17h.01"/>',
    missing:'<circle cx="12" cy="12" r="9.5"/><path d="m9 9 6 6m0-6-6 6"/>',
    ok:'<circle cx="12" cy="12" r="9.5"/><path d="m8 12 2.7 2.7L16 9"/>',
    copies:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1"/>',
    review:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9h.01"/>',
    trash:'<path d="M3 6h18M9 6V3h6v3m-10 0 1 14a1.4 1.4 0 0 0 1.5 1.3h9A1.4 1.4 0 0 0 18 20l1-14M10 10v7m4-7v7"/>'
  };
  function draw(node) {
    node.setAttribute('aria-hidden', 'true');
    // Only fixed application artwork is inserted as SVG.
    node.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + shapes[node.dataset.i] + '</svg>';
    return node;
  }
  const icon = name => {
    const el = make('i');
    el.dataset.i = name;
    return draw(el);
  };
  all('[data-i]').forEach(draw);
  const copy = all('[data-en]').map(el => [el, el.textContent, el.dataset.en]);
  let en = false;
  const t = (fr, eng) => en ? eng : fr;
  const sample = ['GTA5_Enhanced.exe','LemonUI.SHVDN3.dll','ScriptHookV.dll','dinput8.dll',
    'ScriptHookVDotNet.asi','ScriptHookVDotNet2.dll'];
  const savedKey = 'rewind.reports.v1';
  const demo = () => ({ ...Rewind.analyse(sample), source:'demo' });
  let report = demo();
  let active = 'all';
  let expanded = report.checks[0].key;
  let noticeTimer;
  let scanning = null;

  function statusLabel(type, plural = false) {
    const labels = {
      all:t('Tous','All'),
      moved:t(plural?'Mal placés':'Mal placé','Misplaced'),
      missing:t(plural?'Manquants':'Manquant','Missing'),
      copies:t(plural?'Doublons':'Doublon', plural?'Duplicates':'Duplicate'),
      review:t('À vérifier','Review'),
      ok:t('En place','In place')
    };
    return labels[type];
  }
  function explain(check) {
    const { key, status, file } = check;
    const hook = key === 'hook';
    const ui = key === 'ui2' || key === 'ui3';
    const loader = key === 'loader';
    const why = ui
      ? t('Les scripts qui utilisent cette version de LemonUI la cherchent normalement dans le dossier scripts. Ailleurs, leur menu risque de ne pas apparaître.',
          'Scripts using this version of LemonUI normally look for it in the scripts folder. Their menus may not appear if it is elsewhere.')
      : hook
      ? t('Les extensions qui dépendent de Script Hook V risquent de ne pas démarrer si cette bibliothèque manque à côté de l’exécutable du jeu.',
          'Plugins that depend on Script Hook V may not start if this library is missing next to the game executable.')
      : loader
      ? t('Le chargeur ASI habituel permet de démarrer les extensions .asi. Son absence peut empêcher leur chargement, sauf si tu utilises un autre chargeur.',
          'The standard ASI loader starts .asi plugins. If it is absent, those plugins may not start unless you use a different loader.')
      : key === 'bridge'
      ? t('Ce module charge les scripts .NET. Sans lui à la racine du jeu, ScriptHookVDotNet peut ne pas démarrer.',
          'This plugin loads .NET scripts. ScriptHookVDotNet may not start without it in the game root.')
      : t('Cette bibliothèque fait partie de ScriptHookVDotNet. Une installation incomplète peut bloquer les scripts qui dépendent de cette version.',
          'This library is part of ScriptHookVDotNet. An incomplete installation can prevent scripts that use this version from loading.');
    if (status === 'ok') return [
      t('Le nom et l’emplacement correspondent à l’installation standard.', 'The name and location match the standard layout.'),
      t('Ne déplace pas ce fichier. Sa version et son contenu restent à vérifier si le problème persiste.', 'Leave this file in place. If the problem persists, check its version and contents.')
    ];
    if (status === 'review') return [why, (report.alternate
      ? t('Un autre nom de chargeur possible a été repéré. ', 'Another potential loader name was found. ') : '') +
      t('Vérifie d’abord quel chargeur ASI tu utilises. Si tu as choisi celui de Script Hook V, vérifie dinput8.dll à la racine. N’ajoute pas de deuxième chargeur.',
        'Identify your ASI loader first. If you use the one bundled with Script Hook V, check for dinput8.dll in the game root. Do not add a second loader.')];
    if (status === 'copies') return [
      t('Plusieurs fichiers portent ce nom, dont un au bon endroit. Les autres peuvent être des sauvegardes ou des versions différentes.',
        'Several files share this name, including one in the expected location. The others may be backups or different versions.'),
      t('Compare les versions et vérifie le guide du mod avant de déplacer une copie. Deux noms identiques ne prouvent pas un conflit.',
        'Compare versions and check the mod guide before moving a copy. Matching names alone do not prove a conflict.')
    ];
    if (ui) return [why, t('Si tu utilises le dossier par défaut, sauvegarde tes fichiers puis place le contenu du dossier SHVDN' + key.at(-1) + ' de LemonUI dans scripts, sans sous-dossier supplémentaire.',
      'If you use the default directory, back up your files, then put the contents of LemonUI’s SHVDN' + key.at(-1) + ' folder directly inside scripts.')];
    if (hook) return [why, t('Après sauvegarde, place la version de ScriptHookV.dll compatible avec ton jeu à côté de son exécutable. Vérifie le guide si le jeu vient d’être mis à jour.',
      'After backing up, put the compatible version of ScriptHookV.dll next to the game executable. Check the guide if the game was just updated.')];
    return [why, t('Après sauvegarde, vérifie ' + file + ' à la racine du jeu. Rétablis le fichier .asi et les deux DLL de la même version compatible avec ton édition.',
      'After backing up, check for ' + file + ' in the game root. Restore the .asi file and both DLLs from the same release compatible with your edition.')];
  }
  const full = path => 'GTA V/' + path;
  const current = item => item.paths.length ? item.paths.map(full).join('\n') : t('Introuvable dans les dossiers vérifiés','Not found in the folders checked');
  const modeName = () => ({
    demo:t('Exemple','Example'), folder:t('Local','Local'), list:t('Liste','List'),
    saved:t('Historique','History')
  })[report.source];
  function scope() {
    if (report.source === 'demo') return t('Exemple fictif. Lance une analyse pour vérifier tes propres fichiers.', 'Sample data. Run a scan to check your own files.');
    const type = report.input === 'list' ? t('Liste fournie', 'Supplied list') : t('Dossier local','Local folder');
    return type + ' · ' + stamp(report.time) + ' · ' + t('Chemins standards uniquement. Versions non vérifiées.', 'Standard paths only. Versions not checked.');
  }
  const stamp = time => new Date(time).toLocaleString(en?'en-GB':'fr-FR', { dateStyle:'short', timeStyle:'short' });
  function details(item) {
    const body = make('div','detail');
    body.id = 'detail-' + item.key;
    const locations = make('div');
    locations.append(make('h3','',t('Emplacement actuel','Current location')),make('div','path',current(item)));
    if (item.status !== 'ok') locations.append(make('h3','',t('Emplacement attendu','Expected location')),make('div','path',full(item.target)));
    const advice = make('div');
    const [why, how] = explain(item);
    const link = make('a','link',t('Guide de l’auteur','Author’s guide'));
    link.append(icon('ext'));
    link.href = item.doc;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    advice.append(make('h3','',t('Pourquoi ?','Why?')),make('p','',why),
      make('h3','',t('Que faire ?','What to do')),make('p','',how),link);
    body.append(locations,advice);
    return body;
  }
  function showRows() {
    const rows = $('rows');
    rows.replaceChildren();
    if (!report.checks.length) {
      const blank = make('div','blank');
      blank.append(make('h3','',t('Aucun composant reconnu','No recognised components')),
        make('p','',t('Le dossier du jeu est reconnu, mais aucun mod pris en charge n’a été identifié. Choisis le profil attendu dans « Nouvelle analyse » pour vérifier les fichiers manquants.',
          'The game folder was recognised, but no supported mod was found. Choose an expected setup under “New scan” to check for missing files.')));
      rows.append(blank);
    }
    for (const item of report.checks) {
      if (active !== 'all' && item.status !== active) continue;
      const row = make('div','finding');
      row.dataset.state = item.status;
      const head = make('button','rowhead');
      head.type = 'button';
      head.append(icon(item.status),make('span','name',item.file),
        make('span','pathshort',item.paths.length ? full(item.paths[0]) : '—'),
        make('span','state',statusLabel(item.status)),icon('down'));
      const detail = details(item);
      head.setAttribute('aria-controls',detail.id);
      const toggle = open => {
        detail.hidden = !open;
        head.setAttribute('aria-expanded',String(open));
      };
      toggle(expanded === item.key);
      head.onclick = () => {
        const open = detail.hidden;
        for (const btn of all('.rowhead[aria-expanded=true]')) {
          btn.setAttribute('aria-expanded','false');
          $(btn.getAttribute('aria-controls')).hidden = true;
        }
        expanded = open ? item.key : null;
        toggle(open);
      };
      row.append(head,detail);
      rows.append(row);
    }
  }
  function drawReport() {
    $('mode').textContent = modeName();
    $('mode').classList.toggle('real',report.source !== 'demo');
    $('edition').textContent = 'GTA V ' + report.edition;
    $('save').hidden = !['folder','list'].includes(report.source);
    $('save').disabled = !!report.stored;
    $('save').querySelector('span').textContent = report.stored ? t('Gardé','Saved') : t('Garder','Save');
    $('scope').textContent = scope();
    const filters = $('filters');
    filters.replaceChildren();
    filters.hidden = !report.checks.length;
    for (const state of ['all','moved','missing','copies','review','ok']) {
      const count = report.checks.filter(row => state === 'all' || row.status === state).length;
      if (!count) continue;
      const button = make('button','filter',statusLabel(state, true) + ' ');
      button.type = 'button';
      button.dataset.state = state;
      button.append(make('b','',count));
      button.setAttribute('aria-pressed',String(state === active));
      button.onclick = () => {
        if (state === active) return;
        active = state;
        expanded = null;
        for (const b of filters.children) b.setAttribute('aria-pressed',String(b === button));
        showRows();
      };
      filters.append(button);
    }
    showRows();
  }
  function show(result) {
    report = result;
    active = 'all';
    expanded = report.checks[0]?.key;
    drawReport();
    $('live').textContent = modeName() + ' · GTA V ' + report.edition + ' · ' +
      t('Fichiers contrôlés : ', 'Files checked: ') + report.checks.length;
    $('report').focus({preventScroll:true});
    $('report').scrollIntoView({block:'start'});
  }
  function toText() {
    const output = ['Rewind — GTA V ' + report.edition + ' · ' + modeName(), scope(), ''];
    if (!report.checks.length) output.push(t('Aucun composant reconnu. Sélectionne un profil pour tester les prérequis.','No recognised components. Choose a setup to check the requirements.'));
    for (const item of report.checks) {
      const [why, how] = explain(item);
      output.push('[' + statusLabel(item.status) + '] ' + item.file,
        t('Actuel : ','Actual: ') + current(item), t('Attendu : ','Expected: ') + full(item.target), why, how, item.doc, '');
    }
    return output.join('\n');
  }
  $('export').onclick = () => {
    const url = URL.createObjectURL(new Blob(['\uFEFF',toText()],{type:'text/plain;charset=utf-8'}));
    const a = make('a');
    a.href = url;
    a.download = 'Rewind-' + (report.source === 'demo' ? 'demo' : report.time) + '.txt';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url),2000);
  };
  $('demo').onclick = () => show(demo());

  function hint() {
    $('profileHint').textContent = $('profile').value === 'auto' ?
      t('Rewind déduit les contrôles des fichiers reconnus. Si un mod entier manque, choisis son profil dans la liste.',
        'Checks depend on the files detected. If an entire mod is missing, choose its setup from the list.') :
      t('Rewind vérifie aussi les prérequis de ce profil, même si le mod est absent.',
        'Rewind will also check the requirements of this setup, even if the mod is missing.');
  }
  $('profile').onchange = hint;
  function busy(value) {
    for (const id of ['pick','profile','submitList']) $(id).disabled = value;
    $('progress').hidden = !value;
    $('progress').textContent = value ? t('Vérification en cours…','Checking files…') : '';
  }
  const scanDialog = $('scanDialog');
  const savedDialog = $('savedDialog');
  all('[data-scan]').forEach(button => button.onclick = () => {
    if (savedDialog.open) savedDialog.close();
    $('error').hidden = true;
    $('manual').open = false;
    busy(false);
    scanDialog.showModal();
  });
  const errors = {
    root:['Sélectionne le dossier qui contient directement GTA5.exe ou GTA5_Enhanced.exe. Dans une liste, écris ce nom seul sur une ligne, sans le chemin du PC.',
      'Choose the folder directly containing GTA5.exe or GTA5_Enhanced.exe. For lists, enter that file name on its own line without the PC path.'],
    ambiguous:['Deux éditions détectées à la racine. Sélectionne une seule installation ou utilise une liste de chemins.',
      'Both editions found in the root. Select one installation or enter a list of paths.'],
    unsupported:['Ce navigateur ne permet pas de lire les chemins. Essaie Chrome ou Edge sur PC, ou colle une liste.',
      'Your browser cannot list folder paths. Try Chrome or Edge on PC, or paste a list.'],
    access:['Accès impossible. Choisis uniquement le dossier du jeu ou utilise la liste de chemins.',
      'Could not open this folder. Select only your game folder or use a list of paths.']
  };
  function error(err) {
    if (err.name === 'AbortError') return;
    $('error').textContent = t(...(Object.hasOwn(errors,err.message) ? errors[err.message] : errors.access));
    $('error').hidden = false;
    $('error').scrollIntoView({block:'nearest'});
  }
  async function run(source, task) {
    $('error').hidden = true;
    const controller = new AbortController();
    scanning = controller;
    busy(true);
    try {
      const result = await task($('profile').value,controller.signal);
      if (controller.signal.aborted || !scanDialog.open) return;
      scanDialog.close();
      show({ ...result, source, input:source, time:Date.now() });
    } catch (err) {
      if (!controller.signal.aborted) error(err);
    } finally {
      if (scanning === controller) {
        scanning = null;
        busy(false);
      }
    }
  }
  function pickFallback() {
    const input = $('directory');
    if (!('webkitdirectory' in input)) return error(Error('unsupported'));
    input.value = '';
    input.click();
  }
  $('pick').onclick = () => {
    $('error').hidden = true;
    if (typeof window.showDirectoryPicker !== 'function') return pickFallback();
    run('folder', async (profile,signal) => {
      const handle = await window.showDirectoryPicker({mode:'read'});
      return Rewind.fromHandle(handle,profile,signal);
    });
  };
  $('directory').onchange = event => {
    if (!scanDialog.open || !event.target.files?.length) return;
    run('folder', profile => Rewind.fromFiles(event.target.files,profile));
    event.target.value = '';
  };
  $('submitList').onclick = () => run('list',profile => Rewind.analyse($('list').value.split(/\r?\n/),profile));
  function abortScan() {
    scanning?.abort();
    $('list').value = '';
    $('directory').value = '';
  }
  scanDialog.addEventListener('close',abortScan);
  all('[data-close]').forEach(btn => btn.onclick = () => btn.closest('dialog').close());
  for (const dlg of [scanDialog,savedDialog]) {
    dlg.onclick = ev => {
      if (ev.target !== dlg) return;
      const r = dlg.getBoundingClientRect();
      if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) dlg.close();
    };
  }

  // History is opt-in. Persist only the recognised, normalised entries, not a file list.
  function readSaved() {
    const arr = JSON.parse(localStorage.getItem(savedKey) || '[]');
    if (!Array.isArray(arr)) throw Error('history');
    return arr.slice(0,10).flatMap(entry => {
      try {
        if (!entry || !Number.isSafeInteger(entry.time) || entry.time <= 0 || entry.time > 8640000000000000 ||
          !['folder','list'].includes(entry.input) || !Array.isArray(entry.paths) || !Rewind.profiles.includes(entry.profile)) return [];
        const { paths, profile } = Rewind.analyse(entry.paths,entry.profile);
        return [{ time:entry.time, input:entry.input, paths, profile }];
      } catch { return []; }
    });
  }
  function notify(message) {
    clearTimeout(noticeTimer);
    $('toast').hidden = false;
    $('toast').textContent = message;
    noticeTimer = setTimeout(() => $('toast').hidden = true,3200);
  }
  const unavailable = () => t('Historique indisponible dans ce navigateur. Tu peux exporter le rapport en texte.',
    'History is unavailable in this browser. You can export your report as text.');
  $('save').onclick = () => {
    if (report.stored || !['folder','list'].includes(report.source)) return;
    try {
      const { time, input, paths, profile } = report;
      const entries = [{ time, input, paths, profile }, ...readSaved()].slice(0,10);
      localStorage.setItem(savedKey, JSON.stringify(entries));
      report.stored = true;
      drawReport();
      notify(t('Rapport enregistré dans ce navigateur.', 'Report saved in this browser.'));
    } catch { notify(unavailable()); }
  };
  function history() {
    const items = $('savedItems');
    items.replaceChildren();
    $('historyStatus').textContent = '';
    try {
      const entries = readSaved();
      if (!entries.length) items.append(make('p','',t('Après une analyse, clique sur « Garder » pour la retrouver ici.', 'After a scan, click Save to keep the report here.')));
      for (const entry of entries) {
        const result = Rewind.analyse(entry.paths,entry.profile);
        const row = make('div','saved');
        const open = make('button','','GTA V ' + result.edition);
        const count = result.checks.filter(c => c.status !== 'ok').length;
        open.append(make('span','',stamp(entry.time) + ' · ' + t('Points à revoir : ', 'To review: ') + count));
        open.onclick = () => {
          savedDialog.close();
          show({ ...entry, ...result, source:'saved' });
        };
        const remove = make('button','icon');
        remove.setAttribute('aria-label',t('Supprimer le rapport du ','Delete report from ') + stamp(entry.time));
        remove.append(icon('trash'));
        remove.onclick = () => {
          try {
            const remaining = readSaved().filter(it => it.time !== entry.time);
            if (remaining.length) localStorage.setItem(savedKey, JSON.stringify(remaining));
            else localStorage.removeItem(savedKey);
            if (report.time === entry.time) {
              if (report.source === 'saved') report = demo();
              report.stored = false;
              active = 'all';
              expanded = report.checks[0]?.key;
              drawReport();
            }
            history();
            $('historyStatus').textContent = t('Rapport supprimé.', 'Report deleted.');
          } catch { $('historyStatus').textContent = unavailable(); }
        };
        row.append(open,remove);
        items.append(row);
      }
    } catch { $('historyStatus').textContent = unavailable(); }
  }
  $('history').onclick = () => { history(); savedDialog.showModal(); };

  function setLanguage(code) {
    en = code === 'en';
    document.documentElement.lang = en ? 'en' : 'fr';
    document.title = t('Rewind — Diagnostic de mods GTA V','Rewind — GTA V mod diagnostics');
    $('locale').textContent = en ? 'EN' : 'FR';
    for (const [el,fr,eng] of copy) el.textContent = en ? eng : fr;
    for (const btn of all('[data-close]')) btn.setAttribute('aria-label', t('Fermer','Close'));
    for (const btn of all('[data-lang]')) btn.setAttribute('aria-pressed',String(btn.dataset.lang === code));
    hint();
    drawReport();
  }
  function languages(open) {
    $('langs').hidden = !open;
    $('lang').setAttribute('aria-expanded',String(open));
  }
  function menu(open) {
    $('nav').classList.toggle('open',open);
    $('menu').setAttribute('aria-expanded',String(open));
    $('menu').replaceChildren(icon(open ? 'x' : 'menu'));
  }
  $('lang').onclick = () => languages($('langs').hidden);
  $('menu').onclick = () => menu(!$('nav').classList.contains('open'));
  all('[data-lang]').forEach(btn => btn.onclick = () => {
    setLanguage(btn.dataset.lang);
    languages(false);
    $('lang').focus();
    try { localStorage.setItem('rewind.lang',btn.dataset.lang); } catch { /* optional */ }
  });
  document.addEventListener('click',event => {
    if (!event.target.closest('.langbox')) languages(false);
    if (!event.composedPath().includes($('menu')) && $('nav').classList.contains('open')) menu(false);
  });
  document.addEventListener('keydown',event => {
    if (event.key !== 'Escape') return;
    if (!$('langs').hidden) { languages(false); $('lang').focus(); }
    if ($('nav').classList.contains('open')) { menu(false); $('menu').focus(); }
  });
  let preferred = 'fr';
  try { if (localStorage.getItem('rewind.lang') === 'en') preferred = 'en'; } catch { /* optional */ }
  setLanguage(preferred);
})();
