/* PILPOIL : mesure d'audience (Microsoft Clarity), seulement après accord.
   - Écoute `pilpoil:consent` (émis par script.js) : rien n'est chargé avant
     « Accepter » ; « Refuser » prévient Clarity s'il tournait déjà.
   - L'option « Cookies » est désactivée dans le projet Clarity : l'accord
     passe par l'API de consentement.
   - Événement `contact_envoye` à chaque inscription (`pilpoil:lead`, sans e-mail).
   Chargé AVANT script.js (les deux en defer) pour entendre le choix mémorisé. */
(function () {
  'use strict';
  var CLARITY_ID = 'zqmbzhk6cc';
  var charge = false;

  function charger() {
    if (charge) { return; }
    charge = true;
    window.clarity = window.clarity || function () {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.clarity.ms/tag/' + CLARITY_ID;
    document.head.appendChild(s);
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
    window.clarity('set', 'source', 'landing');
  }

  document.addEventListener('pilpoil:consent', function (e) {
    if (e.detail && e.detail.analytics === true) { charger(); }
    else if (window.clarity) {
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
      window.clarity('consent', false);
    }
  });

  document.addEventListener('pilpoil:lead', function () {
    if (window.clarity) { window.clarity('event', 'contact_envoye'); }
  });
})();
