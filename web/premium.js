'use strict';

(() => {
  const en = document.documentElement.lang === 'en';
  const api = 'https://immune-backend.onrender.com/rewind/checkout';
  const button = document.getElementById('buy-premium');
  const note = document.getElementById('buy-note');
  const price = document.getElementById('premium-price');
  if (!button || !price || !note) return;

  const label = button.firstChild;
  const buy = label.textContent;
  let ready = false;
  let busy = false;

  async function request(method) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 65000);
    try {
      const response = await fetch(api, {method, signal:controller.signal, cache:'no-store', credentials:'omit'});
      if (!response.ok) throw new Error();
      return await response.json();
    } finally { clearTimeout(timer); }
  }

  // Le prix et le mode sont confirmés ensemble avant toute ouverture de Stripe.
  async function refresh() {
    if (busy) return;
    busy = true;
    ready = false;
    button.disabled = true;
    label.textContent = buy;
    price.textContent = '…';
    note.textContent = en ? 'Checking availability…' : 'Vérification de la disponibilité…';
    try {
      const status = await request('GET');
      const units = en ? {day:'day',week:'week',month:'month',year:'year'} : {day:'jour',week:'semaine',month:'mois',year:'an'};
      const unit = units[status.interval];
      const count = status.interval_count ?? 1;
      if (!status.configured || typeof status.test !== 'boolean' || !Number.isInteger(status.amount)
          || status.amount < 0 || !Number.isInteger(count) || count < 1 || typeof unit !== 'string') throw new Error();
      const amount = new Intl.NumberFormat(en ? 'en-GB' : 'fr-FR', {style:'currency',currency:status.currency,
        minimumFractionDigits:status.amount % 100 ? 2 : 0}).format(status.amount / 100);
      const suffix = en
        ? (count > 1 ? `every ${count} ${unit}s` : `per ${unit}`)
        : (count > 1 ? `${unit === 'semaine' ? 'toutes les' : 'tous les'} ${count} ${unit}${unit === 'mois' ? '' : 's'}` : `par ${unit}`);
      price.textContent = amount + ' ' + suffix;
      note.textContent = status.test
        ? (en ? 'Test mode. You won’t be charged.' : 'Mode test. Aucun argent ne sera prélevé.')
        : (en ? 'Renews automatically. Cancel anytime.' : 'Renouvellement automatique. Résilie quand tu veux.');
      ready = true;
    } catch {
      price.textContent = en ? 'Unavailable' : 'Indisponible';
      note.textContent = en ? 'Can’t check the price right now.' : 'Impossible de vérifier le prix pour le moment.';
      label.textContent = en ? 'Retry' : 'Réessayer';
    } finally {
      busy = false;
      button.disabled = false;
    }
  }

  button.addEventListener('click', async () => {
    if (busy) return;
    if (!ready) return refresh();
    button.disabled = busy = true;
    note.textContent = en ? 'Opening secure checkout…' : 'Ouverture du paiement sécurisé…';
    try {
      const url = new URL((await request('POST')).url);
      if (url.origin !== 'https://checkout.stripe.com') throw new Error();
      location.assign(url.href);
    } catch {
      note.textContent = en ? 'Couldn’t open checkout. Try again in a minute.' : 'Le paiement ne s’ouvre pas. Réessaie dans une minute.';
      button.disabled = busy = false;
      ready = false;
      label.textContent = en ? 'Retry' : 'Réessayer';
    }
  });
  addEventListener('pageshow', event => {
    if (event.persisted) { busy = false; refresh(); }
  });
  refresh();
})();
