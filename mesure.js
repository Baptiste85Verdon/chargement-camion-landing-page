/* PILPOIL : mesure d'audience (Microsoft Clarity, projet zqmbzhk6cc), seulement après accord.
   - Écoute `pilpoil:consent` (émis par script.js) : rien n'est chargé avant « Accepter » ;
     « Refuser » prévient Clarity s'il tournait déjà. L'option « Cookies » est désactivée
     dans le projet Clarity : l'accord passe par l'API de consentement.
   - Étiquettes de session (Clarity : Filtres → Custom tags) :
       source = landing            pour séparer des visites du MVP (source = mvp)
       version_landing = v4.3      pour comparer les versions de la page
   - Événements (Clarity : Filtres → Smart events, et entonnoirs) :
       contact_envoye              demande d'accès envoyée (`pilpoil:lead`, sans l'e-mail)
       vu_<section>                section restée au moins 3 s à l'écran : hero, probleme,
                                   chiffres, avant_apres, etapes, comparatif, faq, formulaire
       faq_<sujet>_ouverte         question ouverte par le visiteur (pas l'ouverture
                                   automatique) : prix, logiciel_tournees, saisie,
                                   contraintes, quand_tester, email
       clic_acces_<endroit>        bouton d'accès anticipé : entete, hero, apres_chiffres,
                                   apres_etapes, apres_comparatif
       formulaire_saisi            le visiteur commence à taper son e-mail
       source_ouverte_<site>       lien vers une source : cci, sdes, inrs
       plan_rejoue                 bouton « Rejouer » du plan
       camion_clique               logo-camion du pied de page
   Le temps passé par zone, la profondeur de défilement et les clics viennent de Clarity
   lui-même (cartes d'attention, de défilement et de clics), sans code.
   Chargé AVANT script.js (les deux en defer) pour entendre le choix mémorisé. */
(function () {
  'use strict';
  var CLARITY_ID = 'zqmbzhk6cc';
  var VERSION = 'v4.3';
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
    window.clarity('set', 'version_landing', VERSION);
  }

  document.addEventListener('pilpoil:consent', function (e) {
    if (e.detail && e.detail.analytics === true) { charger(); }
    else if (window.clarity) {
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
      window.clarity('consent', false);
    }
  });

  // Rien n'est envoyé sans accord : sans Clarity chargé, suivre() ne fait rien.
  function suivre(nom) {
    if (window.clarity) { window.clarity('event', nom); }
  }

  document.addEventListener('pilpoil:lead', function () { suivre('contact_envoye'); });

  document.addEventListener('DOMContentLoaded', function () {
    // Sections vues : la moitié de la section (ou de l'écran) visible pendant 3 s.
    var sections = {
      'h-hero': 'hero', 'h-probleme': 'probleme', 'h-chiffres': 'chiffres', 'h-avant': 'avant_apres',
      'h-etapes': 'etapes', 'h-comparatif': 'comparatif', 'h-faq': 'faq', 'h-final': 'formulaire'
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

    // FAQ, dans l'ordre de la page. Seules les ouvertures faites par le visiteur comptent.
    var sujets = ['prix', 'logiciel_tournees', 'saisie', 'contraintes', 'quand_tester', 'email'];
    document.querySelectorAll('#questions details').forEach(function (d, i) {
      var resume = d.querySelector('summary');
      if (!resume) { return; }
      resume.addEventListener('click', function () {
        if (!d.open) { suivre('faq_' + (sujets[i] || 'q' + (i + 1)) + '_ouverte'); }
      });
    });

    // Boutons d'accès anticipé, selon leur place dans la page.
    var endroits = { 'h-hero': 'hero', 'h-chiffres': 'apres_chiffres', 'h-etapes': 'apres_etapes', 'h-comparatif': 'apres_comparatif' };
    document.querySelectorAll('[data-cta]').forEach(function (cta) {
      var section = cta.closest('section[aria-labelledby]');
      var endroit = section ? endroits[section.getAttribute('aria-labelledby')] : 'entete';
      cta.addEventListener('click', function () { suivre('clic_acces_' + (endroit || 'autre')); });
    });

    // Début de saisie de l'e-mail (pas le simple focus : les boutons d'accès y placent le curseur).
    var champ = document.querySelector('[data-lead-form] input[type="email"]');
    if (champ) {
      champ.addEventListener('input', function () { suivre('formulaire_saisi'); }, { once: true });
    }

    // Sources des chiffres (sous les chiffres et dans le pied de page).
    var sites = { 'cci-paris-idf.fr': 'cci', 'developpement-durable.gouv.fr': 'sdes', 'inrs.fr': 'inrs' };
    document.querySelectorAll('a[href^="http"]').forEach(function (lien) {
      var site = Object.keys(sites).filter(function (d) { return lien.hostname.slice(-d.length) === d; })[0];
      if (site) { lien.addEventListener('click', function () { suivre('source_ouverte_' + sites[site]); }); }
    });

    var rejouer = document.querySelector('[data-replay]');
    if (rejouer) { rejouer.addEventListener('click', function () { suivre('plan_rejoue'); }); }
    var camion = document.querySelector('[data-truck-go]');
    if (camion) { camion.addEventListener('click', function () { suivre('camion_clique'); }); }
  });
})();
