/* PILPOIL : mesure d'audience (Microsoft Clarity), seulement après accord.
   - Écoute `pilpoil:consent` (émis par script.js) : rien n'est chargé avant
     « Accepter » ; « Refuser » prévient Clarity s'il tournait déjà.
   - L'option « Cookies » est désactivée dans le projet Clarity : l'accord
     passe par l'API de consentement.
   - Événements (visibles dans Clarity : filtres « Smart events », entonnoirs) :
     contact_envoye        inscription réussie (`pilpoil:lead`, sans l'e-mail)
     vu_<section>          section restée au moins 3 s à l'écran (hero, probleme,
                           avant_apres, etapes, quai, comparatif, faq, formulaire)
     faq_q1_ouverte …      question de la FAQ ouverte par le visiteur (1 à 6)
     clic_me_prevenir_*    boutons « Me prévenir » (entete, hero)
     plan_rejoue           bouton « Rejouer » du plan
     camion_clique         logo-camion du pied de page
   Rien n'est envoyé sans accord : `suivre` ne fait rien si Clarity n'est pas chargé.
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

  function suivre(nom) {
    if (window.clarity) { window.clarity('event', nom); }
  }

  document.addEventListener('pilpoil:lead', function () { suivre('contact_envoye'); });

  document.addEventListener('DOMContentLoaded', function () {
    // Sections vues : au moins la moitié de la section (ou de l'écran) visible pendant 3 s.
    var sections = {
      'h-hero': 'hero', 'h-probleme': 'probleme', 'h-avant': 'avant_apres', 'h-etapes': 'etapes',
      'h-quai': 'quai', 'h-comparatif': 'comparatif', 'h-faq': 'faq', 'h-final': 'formulaire'
    };
    if ('IntersectionObserver' in window) {
      var minuteries = new Map();
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var nom = sections[e.target.getAttribute('aria-labelledby')];
          var visible = e.intersectionRatio >= 0.5 ||
            e.intersectionRect.height >= window.innerHeight * 0.5;
          if (visible && !minuteries.has(e.target)) {
            minuteries.set(e.target, setTimeout(function () {
              suivre('vu_' + nom);
              obs.unobserve(e.target);
            }, 3000));
          } else if (!visible && minuteries.has(e.target)) {
            clearTimeout(minuteries.get(e.target));
            minuteries.delete(e.target);
          }
        });
      }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
      Object.keys(sections).forEach(function (id) {
        var section = document.querySelector('section[aria-labelledby="' + id + '"]');
        if (section) { obs.observe(section); }
      });
    }

    // FAQ : seulement les ouvertures faites par le visiteur (pas l'ouverture automatique).
    document.querySelectorAll('#questions details').forEach(function (d, i) {
      var resume = d.querySelector('summary');
      if (!resume) { return; }
      resume.addEventListener('click', function () {
        if (!d.open) { suivre('faq_q' + (i + 1) + '_ouverte'); }
      });
    });

    // Clics utiles.
    var ctas = document.querySelectorAll('[data-cta]');
    if (ctas[0]) { ctas[0].addEventListener('click', function () { suivre('clic_me_prevenir_entete'); }); }
    if (ctas[1]) { ctas[1].addEventListener('click', function () { suivre('clic_me_prevenir_hero'); }); }
    var rejouer = document.querySelector('[data-replay]');
    if (rejouer) { rejouer.addEventListener('click', function () { suivre('plan_rejoue'); }); }
    var camion = document.querySelector('[data-truck-go]');
    if (camion) { camion.addEventListener('click', function () { suivre('camion_clique'); }); }
  });
})();
