'use strict';

async function showCheckoutTest() {
  const state = new URLSearchParams(location.search).get('essai');
  if (state !== '1') return;
  const section = document.getElementById('essai');
  const message = document.getElementById('test-message');
  const button = document.getElementById('open-test');
  const endpoint = 'https://immune-backend.onrender.com/rewind/checkout/test';
  section.hidden = false;
  message.textContent = 'Vérification du mode test… Le serveur peut mettre une minute à se réveiller.';
  try {
    const status = await fetch(endpoint, {cache: 'no-store', credentials: 'omit'});
    if (!status.ok) throw new Error();
    if (!(await status.json()).configured) {
      message.textContent = 'Le paiement de test est désactivé.';
      return;
    }
    message.textContent = '';
    button.hidden = false;
  } catch {
    message.textContent = 'Le service de test est momentanément indisponible.';
    return;
  }
  button.addEventListener('click', async () => {
    button.disabled = true;
    message.textContent = 'Ouverture de Stripe…';
    try {
      const response = await fetch(endpoint, {method: 'POST', credentials: 'omit'});
      if (!response.ok) throw new Error();
      const url = new URL((await response.json()).url);
      if (url.origin !== 'https://checkout.stripe.com') throw new Error();
      location.assign(url.href);
    } catch {
      message.textContent = 'Impossible d’ouvrir Stripe. Tu peux réessayer.';
      button.disabled = false;
    }
  });
}

showCheckoutTest();
