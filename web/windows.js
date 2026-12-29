'use strict';

(() => {
  const en = document.documentElement.lang === 'en';
  const field = document.getElementById('file');
  const output = document.getElementById('result');
  const versions = Array.from(document.querySelectorAll('#manifest dt'), dt => ({
    name: dt.textContent.trim(),
    size: Number(dt.dataset.bytes),
    digest: dt.nextElementSibling.textContent.trim()
  }));
  function show(state, text) {
    output.dataset.state = state;
    output.textContent = text;
  }
  if (!window.crypto?.subtle || !window.File?.prototype.arrayBuffer) {
    show('stop', en ? 'Verification unavailable. Use an up-to-date browser on the official HTTPS site.' :
      'Vérification indisponible. Utilise un navigateur à jour sur le site officiel en HTTPS.');
    return;
  }
  document.getElementById('pick').hidden = false;
  let current = 0;
  field.addEventListener('change', async () => {
    const id = ++current;
    const file = field.files[0];
    field.value = '';
    if (!file) return show('', '');
    const mismatch = en ? 'No match for these versions. Do not open this file. Check its source and version.' :
      'Aucune correspondance avec ces versions. N’ouvre pas ce fichier. Vérifie sa provenance et sa version.';
    const candidates = versions.filter(v => v.size === file.size);
    if (!candidates.length) return show('stop', mismatch);
    show('busy', en ? 'Checking…' : 'Comparaison en cours…');
    try {
      const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
      if (current !== id) return;
      const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
      const match = candidates.find(v => v.digest === hex);
      if (!match) return show('stop', mismatch);
      show('match', (en ? 'File identical to ' : 'Fichier identique à ') + match.name +
        (en ? '. Run an antivirus scan before opening it.' : '. Lance une analyse antivirus avant de l’ouvrir.'));
    } catch {
      if (current === id) show('stop', en ? 'Unable to verify this file. Do not open it.' :
        'Impossible de vérifier ce fichier. Ne l’ouvre pas.');
    }
  });
  field.addEventListener('cancel', () => { ++current; show('', ''); });
})();
