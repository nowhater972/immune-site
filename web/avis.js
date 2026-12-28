'use strict';

(() => {
  const api = 'https://immune-backend.onrender.com/rewind/beta/review';
  const byId = id => document.getElementById(id);
  const form = byId('review-form');
  const questions = byId('questions');
  const status = byId('status');
  const notice = byId('notice');
  const submit = form.querySelector('button[type="submit"]');
  const error = byId('error');
  const original = submit.textContent;
  const tr = (fr,en) => document.documentElement.lang === 'en' ? en : fr;
  const token = location.hash.slice(1);
  let sending = false;
  function show(message, retry = false) {
    notice.hidden = false;
    status.textContent = message;
    byId('retry').hidden = !retry;
    byId('discord').hidden = retry;
    form.hidden = true;
    notice.focus();
  }
  function expired() {
    show(tr('Ce lien a expiré, a été remplacé ou a déjà servi. Envoie /avis sur Discord pour récupérer ton lien ou ta récompense.',
            'This link expired, was replaced or has already been used. Send /avis on Discord for a fresh link or your reward.'));
  }
  async function post(path, data) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 75000);
    try {
      const response = await fetch(api + path, {
        method:'POST', headers:{'Content-Type':'application/json'}, cache:'no-store',
        credentials:'omit', referrerPolicy:'no-referrer', redirect:'error',
        signal:controller.signal, body:JSON.stringify({...data,token})
      });
      return {status:response.status, data:response.ok ? await response.json() : null};
    } finally { clearTimeout(timer); }
  }
  async function check() {
    questions.disabled = true;
    notice.hidden = false;
    byId('discord').hidden = byId('retry').hidden = true;
    status.textContent = tr('Vérification de ton lien privé…','Checking your private link…');
    try {
      const result = await post('/check',{});
      if (result.status === 410) return expired();
      if (!result.data?.ready) throw new Error();
      notice.hidden = true;
      questions.disabled = form.hidden = false;
    } catch {
      show(tr('Impossible de vérifier le lien pour le moment. Réessaie dans un instant.',
              'We couldn’t verify the link. Try again in a moment.'),true);
    }
  }
  function fail(text) {
    error.textContent = text;
    error.hidden = false;
    error.scrollIntoView({block:'nearest'});
  }
  form.addEventListener('submit',async event => {
    event.preventDefault();
    if (sending || questions.disabled || form.hidden) return;
    const answers = Object.fromEntries(new FormData(form));
    for (const id of ['bugs','idea']) {
      if (!/[\p{L}\p{N}]/u.test(answers[id])) {
        byId(id).focus();
        return fail(tr('Ajoute quelques mots dans ce champ.','Please add a few words to this field.'));
      }
    }
    error.hidden = true;
    sending = questions.disabled = true;
    submit.textContent = tr('Envoi en cours…','Sending…');
    try {
      const result = await post('',answers);
      if (result.status === 410) return expired();
      if (result.status === 400) return fail(tr('Retire les codes, clés et liens privés de tes réponses.',
                                               'Remove any codes, keys and private links from your answers.'));
      if (result.status === 422) return fail(tr('Vérifie les trois réponses obligatoires.','Check the three required answers.'));
      if (!result.data?.saved) throw new Error();
      form.reset();
      history.replaceState(null,'',location.pathname+location.search);
      document.querySelector('.reward').hidden = true;
      show(result.data.dm_sent
        ? tr('Merci ! Ton avis est enregistré. Regarde tes messages privés Discord pour ta clé Premium et le lien officiel. Tu peux aussi envoyer /avis pour les retrouver.',
             'Thank you! Check your Discord messages for your Premium key and the official download. You can also send /avis to retrieve them.')
        : tr('Merci ! Ton avis est enregistré. Le bot n’a pas pu t’envoyer de message privé. Envoie /avis sur Discord pour récupérer ta clé Premium et le lien officiel.',
             'Thank you! Your feedback was saved. The bot couldn’t send you a direct message. Send /avis on Discord to get your Premium key and the official download.'));
    } catch {
      fail(tr('Impossible de confirmer l’envoi. Tes réponses sont toujours ici. Réessaie ou vérifie avec /avis sur Discord.',
              'We couldn’t confirm delivery. Your answers are still here. Try again or check with /avis on Discord.'));
    } finally {
      sending = false;
      questions.disabled = form.hidden;
      submit.textContent = original;
    }
  });
  // Garder le lien privé intact quand on passe la navigation au clavier.
  document.querySelector('.skip').addEventListener('click', event => {
    event.preventDefault();
    byId('contenu').focus();
  });
  window.addEventListener('hashchange',()=>location.reload());
  byId('retry').addEventListener('click',check);
  if (/^[A-Za-z0-9_-]{43}$/.test(token)) check();
  else if (token) expired();
})();
