'use strict';

(() => {
  const api = 'https://immune-backend.onrender.com';
  const state = document.getElementById('order-state');
  const code = (new URLSearchParams(location.search).get('code') || '').toUpperCase();
  if (!/^RW-[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/.test(code)) {
    state.textContent = 'Aucun code de commande dans cette adresse. Si tu as déjà payé, tape /premium sur Discord.';
    return;
  }
  const command = `/premium code:${code}`;
  document.getElementById('order-code').textContent = code;
  document.getElementById('order-command').textContent = command;
  document.getElementById('order-steps').hidden = false;
  document.getElementById('copy-code').addEventListener('click', async (event) => {
    try {
      await navigator.clipboard.writeText(command);
      event.target.textContent = 'Copié';
    } catch {
      event.target.textContent = 'Copie impossible : sélectionne le code à la main';
    }
  });

  let tries = 0;
  async function check() {
    tries += 1;
    try {
      const response = await fetch(`${api}/rewind/order/${code}`, {cache: 'no-store', credentials: 'omit'});
      if (response.status === 404) {
        state.textContent = 'Ce code de commande est inconnu.';
        return;
      }
      if (!response.ok) throw new Error();
      const order = await response.json();
      if (order.claimed) {
        state.textContent = 'Ta clé a déjà été remise sur Discord. Tape /premium pour la revoir.';
      } else if (order.paid) {
        state.textContent = 'Paiement de test confirmé. Suis les étapes pour recevoir ta clé.';
      } else {
        state.textContent = 'Paiement pas encore confirmé.';
        if (tries < 10) setTimeout(check, 6000);
      }
    } catch {
      state.textContent = 'Le service ne répond pas encore. Ton code reste valable.';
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
