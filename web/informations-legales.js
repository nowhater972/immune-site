'use strict';
(() => {
  const en = document.documentElement.lang === 'en';
  const translation = document.getElementById('english-terms');
  if (en) {
    const main = document.getElementById('contenu');
    main.replaceChildren(translation.content);
    if (new URL(location.href).searchParams.has('lang')) {
      for (const link of main.querySelectorAll('a[href^="/"]')) {
        const target = new URL(link.href);
        target.searchParams.set('lang', 'en');
        link.href = target.href;
      }
    }
  }
  translation.remove();
  const panel = document.querySelector('#preferences');
  const message = document.querySelector('#pref-status');
  function clearSettings(keys, confirmation) {
    try {
      for (const key of keys) localStorage.removeItem(key);
      message.textContent = confirmation;
    } catch {
      message.textContent = en ? 'Storage unavailable. Check your browser settings.' : 'Accès au stockage indisponible. Vérifie les paramètres du navigateur.';
    }
  }
  panel.querySelector('#clear-guide').addEventListener('click', () =>
    clearSettings(['rewind.guide.v1','rewind.guide.beta78.v1'], en ? 'Progress cleared in both guides. Reload any open guide tabs.' : 'Coches effacées pour les deux guides. Recharge les onglets ouverts.'));
  panel.querySelector('#clear-lang').addEventListener('click', () =>
    clearSettings(['rewind.language'], en ? 'Automatic language restored for future pages without a language in the link.' : 'Langue automatique rétablie pour les prochaines pages sans langue imposée dans le lien.'));
  panel.hidden = false;
})();
