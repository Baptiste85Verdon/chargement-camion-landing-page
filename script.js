/* PILPOIL, landing V4 (base V3.8)
   - formulaire e-mail (validation, états, envoi si data-endpoint est renseigné)
   - bouton « Rejouer » de l'animation du plan
   - bascule « votre équipe » → « PILPOIL » quand la barre avant/avec apparaît
   Aucun traceur ici : Baptiste peut écouter l'événement `pilpoil:lead` (voir README). */
(function () {
  'use strict';
  window.__pilpoil = true; // script chargé : le filet de sécurité de <head> ne retire pas la classe .anim

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // Envoie l'e-mail. Sans data-endpoint, rien n'est enregistré (mode maquette).
  // Avec data-apikey, data-endpoint est la table Supabase `contacts_pro` : la clé
  // publique suffit (la table accepte les ajouts, personne ne peut la lire) et
  // le message est adapté à ses colonnes.
  function sendLead(payload, endpoint, apikey) {
    if (!endpoint) {
      console.warn('[PILPOIL] data-endpoint vide : l\'e-mail n\'est PAS enregistré (mode maquette).');
      return wait(500);
    }
    var headers = { 'Content-Type': 'application/json' };
    var body = payload;
    if (apikey) {
      headers.apikey = apikey;
      headers.Prefer = 'return=minimal';
      body = {
        email: payload.email,
        message: 'Demande d\'accès anticipé (formulaire ' + payload.source + ', page ' + payload.page + ')',
        consentement: true
      };
    }
    return fetch(endpoint, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(body)
    }).then(function (res) { if (!res.ok) { throw new Error('HTTP ' + res.status); } });
  }

  document.querySelectorAll('[data-lead-form]').forEach(function (form) {
    var input = form.querySelector('input[type="email"]');
    var button = form.querySelector('button[type="submit"]');
    var error = form.querySelector('.error');
    var label = button.textContent;

    function showError(msg) {
      error.textContent = msg;
      error.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
    }
    function clearError() {
      error.hidden = true;
      error.textContent = '';
      input.removeAttribute('aria-invalid');
    }
    input.addEventListener('input', clearError);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = input.value.trim();
      if (!email) { showError('Saisissez votre e-mail professionnel.'); return; }
      if (!EMAIL_RE.test(email)) { showError('Cette adresse semble incomplète. Exemple : prenom@entreprise.fr'); return; }
      clearError();
      button.disabled = true;
      button.textContent = 'Envoi…';

      sendLead({
        email: email,
        source: form.getAttribute('data-source') || 'landing',
        page: location.pathname,
        sentAt: new Date().toISOString()
      }, form.getAttribute('data-endpoint'), form.getAttribute('data-apikey')).then(function () {
        // Événement sans e-mail, pour les traceurs.
        document.dispatchEvent(new CustomEvent('pilpoil:lead', { detail: { source: form.getAttribute('data-source') || 'landing' } }));
        form.innerHTML = '<p class="success" role="status" tabindex="-1"><svg class="ok-check" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7"/></svg><span>Merci, c\'est noté.</span><small>On vous écrit dès que la démo est ouverte.</small></p>';
        var ok = form.querySelector('.success');
        if (ok) { ok.focus(); }
      }).catch(function () {
        button.disabled = false;
        button.textContent = label;
        showError('L\'envoi a échoué. Réessayez dans un instant.');
      });
    });
  });

  // Rejouer l'animation du plan
  var replay = document.querySelector('[data-replay]');
  var plan = document.querySelector('.plan-svg');
  // Relance automatique toutes les REJOUER_MS, seulement quand le plan est à l'écran
  // et l'onglet visible (jamais avec « réduire les animations »).
  var REJOUER_MS = 8000;
  function rejouerPlan() {
    plan.classList.add('is-reset');
    void plan.getBoundingClientRect(); // force le recalcul pour relancer les animations
    plan.classList.remove('is-reset');
  }
  if (replay && plan) {
    var planVisible = true;
    var minuterie = null;
    var relancerMinuterie = function () {
      clearInterval(minuterie);
      minuterie = setInterval(function () {
        if (planVisible && !document.hidden) { rejouerPlan(); }
      }, REJOUER_MS);
    };
    replay.addEventListener('click', function () { rejouerPlan(); relancerMinuterie(); });
    var animationsReduites = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!animationsReduites) {
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) { planVisible = e[0].isIntersecting; }).observe(plan);
      }
      relancerMinuterie();
    }
  }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var typeExample = function () {}; // remplacée plus bas (T1)

  // Animations au défilement : l'élément reçoit .is-played quand il est assez visible.
  // L'état de départ est posé en CSS sous .anim (classe ajoutée dans <head>), donc rien ne « saute ».
  // Déclenchement : l'animation part dès que l'élément entre à l'écran, quand 10 % de
  // l'élément (THRESHOLD) dépasse une ligne placée à 92 % de la hauteur de l'écran
  // (ENTREE = marge basse de 8 %). Pour les éléments très hauts, on n'attend jamais plus
  // que 15 % de l'écran (voir `seuil`), pour ne pas dépendre de la hauteur du bloc.
  var ENTREE = '0px 0px -8% 0px';
  var THRESHOLD = 0.1;
  // Ligne des cartes empilées « Comment ça marche » (écran large) : inchangée, 40 %.
  var TRIGGER = 0.4;
  function playOnView(els, onPlay) {
    if (!els.length || !('IntersectionObserver' in window) || reduce) { return; }
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var assez = entry.intersectionRatio >= THRESHOLD ||
          entry.intersectionRect.height >= window.innerHeight * 0.15;
        if (entry.isIntersecting && assez) {
          entry.target.classList.add('is-played');
          obs.unobserve(entry.target);
          if (onPlay) { onPlay(entry.target); }
        }
      });
    }, { rootMargin: ENTREE, threshold: [0, 0.05, THRESHOLD, 0.25, 0.5] });
    Array.prototype.forEach.call(els, function (el) { obs.observe(el); });
  }

  // Avant/avec : la carte passe de « votre équipe » à « PILPOIL » (sans barrer la tâche).
  playOnView(document.querySelectorAll('[data-observe-once]'));

  // Étape 2 : les lignes de l'ordre de chargement se placent une à une, puis « Tout rentre ».
  // Étape 3 : la commande C2 est mise en évidence, le reste passe en gris.
  // Écran large : les cartes s'empilent, l'écran se joue quand SA carte passe au premier plan (voir plus bas).
  // Écran étroit : au défilement, comme le reste.
  Array.prototype.forEach.call(document.querySelectorAll('.ui-order li'), function (li, i) { li.style.setProperty('--r', i); });
  var stackMode = !reduce && window.matchMedia('(min-width: 901px)').matches;
  if (!stackMode) { playOnView(document.querySelectorAll('[data-observe-ui]')); }

  // Boutons « Être prévenu » : amènent au formulaire e-mail du bas de page et y placent le curseur.
  document.querySelectorAll('[data-cta]').forEach(function (cta) {
    cta.addEventListener('click', function (e) {
      var input = document.getElementById('email-final');
      if (!input) { return; }
      e.preventDefault();
      input.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      input.focus({ preventScroll: true });
    });
  });

  // Étapes : chaque carte recouvre la précédente (la précédente rétrécit et s'estompe) ; la liste de gauche suit.
  var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));
  var navItems = document.querySelectorAll('.stack-nav li');
  if (cards.length && stackMode) {
    var ticking = false;
    var update = function () {
      ticking = false;
      var current = 0;
      cards.forEach(function (card, i) {
        var top = card.getBoundingClientRect().top;
        // La carte devient l'étape en cours quand son haut passe la ligne de déclenchement
        // (même règle que les autres animations, quelle que soit la hauteur de l'écran).
        if (top <= window.innerHeight * Math.min(TRIGGER, 0.45)) { current = i; }
        var next = cards[i + 1];
        if (next) {
          var h = card.offsetHeight + 40;
          var stick = 104 + i * 14;
          var cover = (h + stick - next.getBoundingClientRect().top) / h;
          card.style.setProperty('--cover', Math.max(0, Math.min(1, cover)).toFixed(3));
        }
      });
      navItems.forEach(function (li, i) { li.classList.toggle('is-current', i === current); });
      var screen = cards[current].querySelector('[data-observe-ui]');
      // L'écran ne se joue que si sa carte est vraiment à l'écran (sinon l'étape 1 se jouerait au chargement de la page).
      if (screen && !screen.classList.contains('is-played') && cards[current].getBoundingClientRect().top < window.innerHeight * 0.6) { screen.classList.add('is-played'); }
    };
    var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  // Pied de page : le camion arrive juste avant que les liens du pied de page soient visibles.
  var truck = document.querySelector('[data-observe-truck]');
  if (truck && 'IntersectionObserver' in window && !reduce) {
    var atBottom = function () {
      var root = document.documentElement;
      if (window.innerHeight + window.scrollY >= root.scrollHeight - 40) {
        truck.classList.add('is-played');
        typeExample();
        window.removeEventListener('scroll', atBottom);
        window.removeEventListener('resize', atBottom);
      }
    };
    window.addEventListener('scroll', atBottom, { passive: true });
    window.addEventListener('resize', atBottom);
    atBottom();
    // Déclenchement principal : juste avant que les liens du pied de page entrent à l'écran
    // (zone élargie de 10 % sous l'écran). Le bas de page reste un filet de sécurité.
    var footLinks = document.querySelector('.foot-mid');
    if (footLinks) {
      var obsFoot = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { truck.classList.add('is-played'); obsFoot.disconnect(); }
      }, { rootMargin: '0px 0px 10% 0px', threshold: 0 });
      obsFoot.observe(footLinks);
    }
  }

  // Clic sur le camion : il recule d'un cran, fonce jusqu'au bord droit de l'écran,
  // revient par la gauche et s'arrête net comme à son arrivée. Coupé avec « réduire les animations ».
  var go = document.querySelector('[data-truck-go]');
  if (go && truck && truck.animate && !reduce) {
    var busy = false;
    var wheels = truck.querySelectorAll('.ft-wheel > g');
    var hop = function (times, ms) {
      Array.prototype.forEach.call(wheels, function (w) {
        w.animate([{ transform: 'none' }, { transform: 'translateY(-14%)' }, { transform: 'none' }], { duration: ms, iterations: times, easing: 'ease-in-out' });
      });
    };
    go.addEventListener('click', function () {
      if (busy) { return; }
      busy = true;
      truck.classList.add('is-played');
      var r = truck.getBoundingClientRect();
      var out = document.documentElement.clientWidth - r.left + 40;   // jusqu'à sortir à droite
      var back = -(r.right + 40);                                         // repart de derrière le bord gauche
      hop(5, 170);
      var away = truck.animate([
        { transform: 'none', easing: 'ease-out' },
        { transform: 'translateX(-16px)', offset: 0.22, easing: 'cubic-bezier(.55, 0, .9, .3)' },
        { transform: 'translateX(' + out + 'px)' }
      ], { duration: 950, fill: 'forwards' });
      away.finished.then(function () {
        hop(4, 260);
        var comeBack = truck.animate([
          { transform: 'translateX(' + back + 'px)', easing: 'cubic-bezier(.2, .8, .2, 1)' },
          { transform: 'translateX(10px)', offset: 0.74, easing: 'ease-in-out' },
          { transform: 'translateX(-4px)', offset: 0.88, easing: 'ease-out' },
          { transform: 'none' }
        ], { duration: 1100 });
        away.cancel();
        return comeBack.finished;
      }).then(function () { busy = false; }, function () { busy = false; });
    });
  }

  // C1 Comparatif : la colonne « Aujourd'hui » est là, puis la colonne PILPOIL monte cellule par cellule
  // et ses coches se posent une à une.
  Array.prototype.forEach.call(document.querySelectorAll('.col-us'), function (cell, i) { cell.style.setProperty('--row', i); });
  // Même déclenchement que le reste : dès l'entrée à l'écran.
  playOnView(document.querySelectorAll('[data-observe-compare]'));

  // Q1 FAQ : la première question s'ouvre toute seule, une fois, si personne n'en a encore ouvert.
  playOnView(document.querySelectorAll('[data-observe-faq]'), function (faq) {
    setTimeout(function () {
      if (!faq.querySelector('details[open]')) {
        var first = faq.querySelector('details');
        if (first) {
          faq.classList.add('is-auto');          // ouverture plus lente que le clic
          first.open = true;
          setTimeout(function () { faq.classList.remove('is-auto'); }, 900);
        }
      }
    }, 300);
  });

  // T1 Formulaire : des exemples d'e-mail s'écrivent puis s'effacent dans le champ, en boucle,
  // tant que la personne n'a pas cliqué dedans. La boucle se met en pause quand le champ n'est plus à l'écran.
  // Sans JS (ou avec « réduire les animations »), le champ garde son exemple fixe.
  var typed = document.getElementById('email-final');
  if (typed && 'IntersectionObserver' in window && !reduce) {
    var fixed = typed.getAttribute('placeholder') || '';
    var examples = [fixed, 'chef.de.quai@votre-societe.fr', 'logistique@cooperative.fr'];
    var started = false, stopped = false, visible = false, timer = null;
    var ex = 0, n = 0, erasing = false;
    typed.setAttribute('placeholder', '');
    var stop = function () {
      stopped = true;
      if (timer) { clearTimeout(timer); timer = null; }
      typed.setAttribute('placeholder', fixed);
    };
    var tick = function () {
      timer = null;
      if (stopped || !visible) { return; }               // en pause hors écran, reprend au retour
      var word = examples[ex];
      if (!erasing) {
        n += 1;
        typed.setAttribute('placeholder', word.slice(0, n) + '|');
        if (n < word.length) { timer = setTimeout(tick, 70); }
        else { erasing = true; timer = setTimeout(tick, 1600); }   // on laisse lire
      } else {
        n -= 1;
        typed.setAttribute('placeholder', n > 0 ? word.slice(0, n) + '|' : '|');
        if (n > 0) { timer = setTimeout(tick, 30); }
        else { erasing = false; ex = (ex + 1) % examples.length; timer = setTimeout(tick, 450); }
      }
    };
    typeExample = function () {
      if (started || stopped) { return; }
      started = true; visible = true;
      timer = setTimeout(tick, 300);
    };
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible && started && !stopped && !timer) { timer = setTimeout(tick, 300); }
    }).observe(typed);
    typed.addEventListener('focus', stop);
    typed.addEventListener('input', stop);
    playOnView([typed], function () { typeExample(); });
  }

  // V4 : le chiffre géant du problème apparaît.
  playOnView(document.querySelectorAll('[data-observe-stat]'));
  // V4.2 Chiffres clés : les nombres comptent jusqu'à leur valeur (1,4 s), une fois.
  playOnView(document.querySelectorAll('[data-observe-figs]'), function (grid) {
    Array.prototype.forEach.call(grid.querySelectorAll('[data-count]'), function (el, k) {
      var end = +el.getAttribute('data-count'), suf = el.getAttribute('data-suffix') || '', t0 = null, dur = 1400;
      var fmt = function (v) { return Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + suf.replace('&nbsp;', '\u00a0'); };
      el.textContent = fmt(0);
      var step = function (t) {
        if (t0 === null) { t0 = t + k * 150; }
        var p = Math.max(0, Math.min(1, (t - t0) / dur));
        el.textContent = fmt(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) { requestAnimationFrame(step); }
      };
      requestAnimationFrame(step);
    });
  });

  // Citations : le guillemet apparaît.
  playOnView(document.querySelectorAll('.quote'));

  // Mode quai : la progression se remplit (haut de la tablette), l'étape 7 se pose sur le plan puis pulse deux fois.
  // Le plan est observé à part : sur mobile il est sous le panneau, donc plus bas dans la page.
  playOnView(document.querySelectorAll('[data-observe-tablet], .tab-plan'));

  // Cookies : le choix est mémorisé ; aucun traceur n'est chargé ici.
  // Baptiste : écouter `pilpoil:consent` (detail.analytics = true/false) pour charger les mesures d'audience.
  var KEY = 'pilpoil-consent';
  var banner = document.getElementById('cookie');
  function readConsent() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function writeConsent(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* stockage indisponible : le choix vaut pour cette visite */ } }
  function announce(v) { document.dispatchEvent(new CustomEvent('pilpoil:consent', { detail: { analytics: v === 'accepted' } })); }
  if (banner) {
    var saved = readConsent();
    if (saved) { announce(saved); } else { banner.hidden = false; }
    banner.querySelectorAll('[data-consent]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var v = btn.getAttribute('data-consent');
        writeConsent(v); announce(v); banner.hidden = true;
      });
    });
    document.querySelectorAll('[data-cookie-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        banner.hidden = false;
        var first = banner.querySelector('button'); if (first) { first.focus(); }
      });
    });
  }
})();
