'use strict';

(() => {
  const isEn = document.documentElement.lang === 'en';
  const api = 'https://immune-backend.onrender.com';
  const state = document.getElementById('order-state');
  const code = (new URLSearchParams(location.search).get('code') || '').toUpperCase();
  if (!/^RW-[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/.test(code)) {
    state.textContent = (isEn ? 'No order code in this link. If you already paid, click “Recevoir ma clé” (Get my key) on Discord and leave the field blank.' : 'Aucun code de commande dans cette adresse. Si tu as déjà payé, clique sur « Recevoir ma clé » sur Discord et laisse la case vide.');
    return;
  }
  document.getElementById('order-code').textContent = code;
  document.getElementById('order-steps').hidden = false;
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
        state.textContent = (isEn ? 'Unknown order code.' : 'Ce code de commande est inconnu.');
        return;
      }
      if (!response.ok) throw new Error();
      const order = await response.json();
      if (order.claimed) {
        state.textContent = (isEn ? 'Your key has already been issued. On Discord, click “Recevoir ma clé” (Get my key) and leave the field blank to see it again.' : 'Ta clé a déjà été remise. Sur Discord, clique sur « Recevoir ma clé » et laisse la case vide pour la revoir.');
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
