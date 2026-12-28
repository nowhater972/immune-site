'use strict';

(() => {
  const isEn = document.documentElement.lang === 'en';
  const api = 'https://immune-backend.onrender.com';
  const state = document.getElementById('order-state');
  const badge = document.querySelector('.checkmark');
  const heading = document.querySelector('h1');
  const steps = document.getElementById('order-steps');
  const hint = document.querySelector('.sub strong');
  const code = (new URLSearchParams(location.search).get('code') || '').toUpperCase();
  if (!/^RW-[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/.test(code)) {
    badge.textContent = '?';
    state.textContent = (isEn ? 'No order code in this link. If you already paid, click “Recevoir ma clé” (Get my key) on Discord and leave the field blank.' : 'Aucun code de commande dans cette adresse. Si tu as déjà payé, clique sur « Recevoir ma clé » sur Discord et laisse la case vide.');
    return;
  }
  document.getElementById('order-code').textContent = code;
  document.getElementById('copy-code').addEventListener('click', async (event) => {
    try {
      await navigator.clipboard.writeText(code);
      event.target.textContent = (isEn ? 'Copied' : 'Copié');
    } catch {
      event.target.textContent = (isEn ? 'Copy failed. Select the code manually.' : 'Copie impossible : sélectionne le code à la main');
    }
  });

  let tries = 0;
  async function check() {
    tries += 1;
    try {
      const response = await fetch(`${api}/rewind/order/${code}`, {cache: 'no-store', credentials: 'omit'});
      if (response.status === 404) {
        badge.textContent = '?';
        state.textContent = (isEn ? 'Unknown order code.' : 'Ce code de commande est inconnu.');
        return;
      }
      if (!response.ok) throw new Error();
      const order = await response.json();
      if (order.claimed || order.paid) {
        badge.textContent = '✓';
        heading.textContent = order.test
          ? (isEn ? 'Test order' : 'Commande de test')
          : (isEn ? 'Thanks for your purchase!' : 'Merci pour ton achat !');
        document.title = heading.textContent + ' · Rewind PC';
        steps.hidden = hint.hidden = !!order.claimed;
      }
      if (order.claimed) {
        state.textContent = isEn ? 'Key already issued. Use /premium on the same Discord account to retrieve it.' : 'Clé déjà remise. Tape /premium sur le même compte Discord pour la retrouver.';
      } else if (order.paid) {
        state.textContent = isEn ? (order.test ? "Payment received (test mode)." : "Payment received.") : `Ton paiement a bien été reçu${order.test ? ' (mode test)' : ''}.`;
      } else {
        state.textContent = (isEn ? 'Payment not confirmed yet.' : 'Paiement pas encore confirmé.');
        if (tries < 10) setTimeout(check, 6000);
      }
    } catch {
      state.textContent = (isEn ? 'The service hasn’t responded yet. Your code is still valid.' : 'Le service ne répond pas encore. Ton code reste valable.');
      if (tries < 10) setTimeout(check, 6000);
    }
  }
  check();
  // Garde le serveur éveillé pendant que tu passes sur Discord (au plus 15 minutes).
  let pings = 0;
  const awake = setInterval(() => {
    fetch(`${api}/health`, {cache: 'no-store', credentials: 'omit'}).catch(() => {});
    if (++pings >= 30) clearInterval(awake);
  }, 30000);
})();
