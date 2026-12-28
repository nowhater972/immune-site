'use strict';

(() => {
  const isEn = document.documentElement.lang === 'en';
  const api = 'https://immune-backend.onrender.com/rewind/checkout';
  const button = document.getElementById('buy-premium');
  const note = document.getElementById('buy-note');
  const price = document.getElementById('premium-price');
  if (!button) return;

  // Le prix et le mode viennent de Stripe : rien à changer ici quand ils évoluent.
  fetch(api, {cache: 'no-store', credentials: 'omit'})
    .then((response) => response.json())
    .then((status) => {
      if (!status.configured) return;
      const amount = new Intl.NumberFormat(isEn ? 'en-GB' : 'fr-FR', {style: 'currency', currency: status.currency,
        minimumFractionDigits: status.amount % 100 ? 2 : 0}).format(status.amount / 100);
      const units = isEn ? {day:'day',week:'week',month:'month',year:'year'} : {day: 'jour', week: 'semaine', month: 'mois', year: 'an'};
      const count = status.interval_count;
      const unit = units[status.interval] || status.interval;
      const suffix = isEn
        ? (count > 1 ? `every ${count} ${unit}s` : `per ${unit}`)
        : (count > 1 ? `tous les ${count} ${unit}${unit === 'mois' ? '' : 's'}` : `par ${unit}`);
      price.textContent = amount + ' ' + suffix;
      if (status.test) note.textContent = (isEn ? 'Test mode. You won’t be charged.' : 'Mode test : aucun argent n’est prélevé pour le moment.');
    })
    .catch(() => {});

  button.addEventListener('click', async () => {
    button.disabled = true;
    const before = note.textContent;
    note.textContent = (isEn ? 'Opening secure checkout…' : 'Ouverture du paiement sécurisé…');
    try {
      const response = await fetch(api, {method: 'POST', credentials: 'omit'});
      if (!response.ok) throw new Error();
      const url = new URL((await response.json()).url);
      if (url.origin !== 'https://checkout.stripe.com') throw new Error();
      location.assign(url.href);
    } catch {
      note.textContent = (isEn ? 'Couldn’t open checkout. Try again in a minute.' : 'Le paiement ne s’ouvre pas. Réessaie dans une minute.');
      button.disabled = false;
    }
  });
  // Retour arrière depuis Stripe : le bouton redevient utilisable.
  addEventListener('pageshow', (event) => { if (event.persisted) button.disabled = false; });
})();
