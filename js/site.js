/* Factory Pro Bike : script commun à toutes les pages, sans dépendance. */
(function () {
  'use strict';
  var racine = document.documentElement;
  racine.classList.add('js');
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var borne = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------- Titres ajustés à la largeur ----------
     Chaque ligne garde la même hauteur ; c'est la largeur des lettres
     (de 60 à 125 %) qui change pour remplir la ligne. */
  var MINI = 60;
  function serrage(w) { return (w < 70 ? .012 : w < 90 ? .012 - (w - 70) * .0016 : -.02).toFixed(4) + 'em'; }
  function ajuster(bloc) {
    var lignes = $$(':scope > span', bloc);
    var place = bloc.clientWidth;
    if (!place) return;
    lignes.forEach(function (l) {
      l.style.fontSize = '';
      var mesure = function (w) { l.style.fontStretch = w + '%'; l.style.letterSpacing = serrage(w); return l.getBoundingClientRect().width; };
      var bas = MINI, haut = 125;
      if (mesure(haut) < place) { l.style.fontSize = (place / l.getBoundingClientRect().width).toFixed(3) + 'em'; l.dataset.w = haut; return; }
      if (mesure(bas) > place) { l.style.fontSize = (place / l.getBoundingClientRect().width * .995).toFixed(3) + 'em'; l.dataset.w = bas; return; }
      for (var i = 0; i < 9; i++) { var m = (bas + haut) / 2; if (mesure(m) > place) haut = m; else bas = m; }
      mesure(bas.toFixed(1)); l.dataset.w = bas;
    });
  }
  var blocs = $$('.ajuste');
  function toutAjuster() { blocs.forEach(function (b) { var t = b.style.transform; b.style.transform = 'none'; ajuster(b); b.style.transform = t; }); }

  /* Entrée du titre principal : les lettres se détendent comme un ressort. */
  function detendre(bloc) {
    if (calme.matches || !bloc) return;
    var t0 = performance.now();
    var lignes = $$(':scope > span', bloc).map(function (l, i) { return { l: l, w: parseFloat(l.dataset.w), i: i }; });
    (function pas(t) {
      var fini = true;
      lignes.forEach(function (o) {
        var s = (t - t0) / 1000 - o.i * .07;
        if (s < 1.15) fini = false;
        var x = s <= 0 ? 1 : Math.exp(-4.6 * s) * Math.cos(13 * s);
        o.l.style.fontStretch = (s >= 1.15 ? o.w : borne(o.w - (o.w - 50) * .8 * Math.max(x, 0) - 4 * Math.max(-x, 0), 50, 150)).toFixed(1) + '%';
      });
      if (!fini) requestAnimationFrame(pas);
    })(t0);
  }

  /* Lance f(el) la première fois que el est visible à l'écran. */
  function quandVisible(el, f) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { f(el); return; }
    var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { o.disconnect(); f(el); } }, { threshold: .3 });
    o.observe(el);
  }

  var h1 = $('h1.ajuste');
  toutAjuster();
  var police = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('italic 850 80px Saira', 'Aé'), document.fonts.ready]) : Promise.resolve();
  police.then(function () { toutAjuster(); quandVisible(h1, detendre); }, toutAjuster);
  /* Arrivée sur #contact depuis une autre page : les titres s'ajustent après le saut, on se recale une fois. */
  var cible = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (cible) {
    var bouge = false, noter = function () { bouge = true; };
    ['wheel', 'touchstart', 'keydown'].forEach(function (n) { window.addEventListener(n, noter, { once: true, passive: true }); });
    var recaler = function () { if (!bouge) cible.scrollIntoView({ block: 'start' }); };
    police.then(function () { requestAnimationFrame(recaler); });
    window.addEventListener('load', function () { requestAnimationFrame(recaler); });
  }
  var largeur = window.innerWidth, attente;
  window.addEventListener('resize', function () {
    if (window.innerWidth === largeur) return;
    largeur = window.innerWidth; clearTimeout(attente); attente = setTimeout(toutAjuster, 80);
  });

  /* ---------- Menu ---------- */
  var burger = $('.burger');
  if (burger) {
    var menu = function (ouvert, rendre) {
      racine.classList.toggle('menu-ouvert', ouvert);
      burger.setAttribute('aria-expanded', String(ouvert));
      burger.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
      if (!ouvert && rendre) burger.focus();
    };
    burger.addEventListener('click', function () { menu(burger.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && racine.classList.contains('menu-ouvert')) menu(false, true); });
    window.matchMedia('(min-width: 1240px)').addEventListener('change', function (e) { if (e.matches) menu(false); });
    window.addEventListener('pageshow', function (e) { if (e.persisted) menu(false); });
    /* un lien du menu (une page, ou « Prendre contact ») ferme le menu tout de suite : on voit où l’on arrive */
    $$('#menu a').forEach(function (a) {
      a.addEventListener('click', function () { if (racine.classList.contains('menu-ouvert')) menu(false); });
    });
  }

  /* ---------- Photos ----------
     Déposer un fichier dans le dossier "photos" avec le nom prévu
     suffit : il remplace le carré barré. */
  var guetteur = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { guetteur.unobserve(e.target); chercherPhoto(e.target); } });
  }, { rootMargin: '600px' }) : null;
  function chercherPhoto(f) {
    var im = new Image();
    im.alt = f.dataset.alt || '';
    im.onload = function () { f.appendChild(im); f.classList.add('a-photo'); };
    im.src = 'photos/' + f.dataset.photo;
  }
  $$('.photo[data-photo]').forEach(function (f) { if (guetteur) guetteur.observe(f); else chercherPhoto(f); });


  /* ---------- Têtes de page : arrivée du titre sur la photo ----------
     Accueil et pages de prestation : la photo recule, le titre monte ligne par ligne,
     puis le texte apparaît. Joué une fois au chargement, même si les animations sont réduites :
     un mouvement court et doux. */
  var tete = $('.vitrine') || $('.service-tete');
  if (tete && tete.animate) {
    var douce = 'cubic-bezier(.16, 1, .3, 1)';
    var photoTete = $('.vitrine-image, .tete-image img', tete);
    if (photoTete) photoTete.animate({ transform: ['scale(1.08)', 'none'] }, { duration: 2200, easing: douce });
    $$('h1 .ligne > span', tete).forEach(function (l, i) {
      l.animate({ transform: ['translateY(105%)', 'none'] }, { duration: 1000, delay: 120 + i * 130, easing: douce, fill: 'backwards' });
    });
    $$('.vitrine-cote, .tete-contenu > :not(h1)', tete).forEach(function (el, i) {
      el.animate({ opacity: [0, 1], transform: ['translateY(1rem)', 'none'] }, { duration: 900, delay: 480 + i * 90, easing: douce, fill: 'backwards' });
    });
  }

  // Accueil : les deux photos de la vitrine se relaient en fondu, toutes les 6 secondes.
  var photosVitrine = $$('.vitrine-image');
  if (photosVitrine.length > 1 && photosVitrine[0].animate) {
    var vue = 0;
    setInterval(function () {
      if (document.hidden) return;
      var suivante = photosVitrine[(vue + 1) % photosVitrine.length];
      if (!suivante.complete || !suivante.naturalWidth) return;
      var avant = photosVitrine[vue];
      vue = (vue + 1) % photosVitrine.length;
      avant.classList.remove('est-vue');
      avant.classList.add('sortante');
      suivante.classList.add('est-vue');
      suivante.animate({ opacity: [0, 1] }, { duration: 1800, easing: 'ease-in-out' })
        .finished.then(function () { avant.classList.remove('sortante'); });
    }, 6000);
  }

  /* ---------- Accueil : photos qui se dévoilent en arrivant à l'écran ---------- */
  var aDevoiler = $$('.galerie li, .thierry-photos figure');
  if (aDevoiler.length) {
    var devoiler = function (el, rang) {
      el.classList.add('vu');
      if (!el.animate) return;
      var d = { duration: 1000, delay: rang * 75, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' };
      el.animate({ opacity: [0, 1], clipPath: ['inset(18% 0 0 0)', 'inset(0 0 0 0)'], transform: ['translateY(2.2rem)', 'none'] }, d);
      var im = $('img', el);
      if (im) im.animate({ scale: [1.22, 1] }, { duration: 1500, delay: d.delay, easing: d.easing, fill: 'backwards' });
    };
    if ('IntersectionObserver' in window) {
      var devoileur = new IntersectionObserver(function (es) {
        var rang = 0;
        es.forEach(function (e) { if (e.isIntersecting) { devoileur.unobserve(e.target); devoiler(e.target, rang++); } });
      }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
      aDevoiler.forEach(function (el) { devoileur.observe(el); });
    } else aDevoiler.forEach(function (el) { el.classList.add('vu'); });
  }

  /* ---------- Accueil : la visionneuse de la galerie ---------- */
  var visio = $('.visionneuse');
  if (visio && visio.showModal) {
    var liens = $$('.galerie a'), vImg = $('img', visio), vLegende = $('figcaption', visio), vCompte = $('.visionneuse-compte', visio), courant = 0;
    var montrerPhoto = function (i, sens) {
      courant = (i + liens.length) % liens.length;
      var source = $('img', liens[courant]);
      vImg.src = liens[courant].getAttribute('href');
      vImg.alt = source.alt;
      vLegende.textContent = source.alt;
      vCompte.textContent = (courant + 1) + ' / ' + liens.length;
      if (vImg.animate) vImg.animate({ opacity: [0, 1], transform: ['translateX(' + (sens || 0) * 2.5 + 'rem) scale(.97)', 'none'] }, { duration: 450, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    };
    liens.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        montrerPhoto(i, 0);
        visio.showModal();
        if (visio.animate) visio.animate({ opacity: [0, 1] }, { duration: 250, easing: 'ease-out' });
      });
    });
    $('.visionneuse-prec', visio).addEventListener('click', function () { montrerPhoto(courant - 1, -1); });
    $('.visionneuse-suiv', visio).addEventListener('click', function () { montrerPhoto(courant + 1, 1); });
    $('.visionneuse-fermer', visio).addEventListener('click', function () { visio.close(); });
    visio.addEventListener('click', function (e) { if (e.target === visio || e.target.tagName === 'FIGURE') visio.close(); });
    visio.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') montrerPhoto(courant - 1, -1);
      if (e.key === 'ArrowRight') montrerPhoto(courant + 1, 1);
    });
    visio.addEventListener('close', function () { var a = liens[courant]; if (a) a.focus({ preventScroll: true }); });
    var x0 = null;
    vImg.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
    vImg.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 45) montrerPhoto(courant + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
  }

  /* ---------- Accueil : descente douce vers le formulaire ----------
     Les liens vers #contact font glisser la page au lieu de sauter,
     puis le formulaire se met en place. Le visiteur peut reprendre la main à tout moment. */
  var contact = $('#contact');
  if (contact) {
    var douceur = 'cubic-bezier(.16, 1, .3, 1)';
    var arrivee = function () {
      if (!contact.animate) return;
      var morceaux = [$('.contact-tete', contact)].concat($$('#demande > :not(.cache)', contact)).filter(function (el) { return el && !el.hidden; });
      morceaux.forEach(function (el, i) {
        el.animate({ opacity: [0, 1], transform: ['translateY(1.6rem)', 'none'] }, { duration: 750, delay: i * 55, easing: douceur, fill: 'backwards' });
      });
      var carte = $('.contact-carte', contact);
      if (carte) carte.animate({ opacity: [0, 1], clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0 0)'] }, { duration: 900, delay: 180, easing: douceur, fill: 'backwards' });
      var nom = $('#f-nom');
      if (nom && window.matchMedia('(hover: hover) and (pointer: fine)').matches) setTimeout(function () { nom.focus({ preventScroll: true }); }, 700);
    };
    var glisser = function (fin) {
      var y0 = window.scrollY, marge = (parseFloat(getComputedStyle(racine).scrollPaddingTop) || 0) + (parseFloat(getComputedStyle(contact).scrollMarginTop) || 0);
      var y1 = Math.min(contact.getBoundingClientRect().top + y0 - marge, document.documentElement.scrollHeight - window.innerHeight);
      var duree = borne(450 + Math.abs(y1 - y0) * .1, 650, 1400), t0 = performance.now(), coupe = false;
      var couper = function () { coupe = true; };
      var evts = ['wheel', 'touchstart', 'keydown'];
      evts.forEach(function (n) { window.addEventListener(n, couper, { passive: true }); });
      var finir = function () { evts.forEach(function (n) { window.removeEventListener(n, couper); }); };
      (function pas(t) {
        if (coupe) { finir(); return; }
        var k = borne((t - t0) / duree, 0, 1), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        window.scrollTo({ top: y0 + (y1 - y0) * e, behavior: 'instant' });
        if (k < 1) requestAnimationFrame(pas); else { finir(); if (fin) fin(); }
      })(t0);
    };
    $$('a[href="#contact"], a[href="index.html#contact"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
        e.preventDefault();
        if (racine.classList.contains('menu-ouvert') && burger) burger.click();
        if (location.hash !== '#contact') history.pushState(null, '', '#contact');
        glisser(arrivee);
      });
    });
    /* Arrivée depuis une autre page : le formulaire se met en place aussi. */
    if (location.hash === '#contact') requestAnimationFrame(arrivee);
  }

  /* ---------- Questions : le tiroir s'ouvre en glissant ----------
     Un seul ouvert à la fois. Petit mouvement déclenché au clic : joué même si les animations sont réduites. */
  $$('.questions').forEach(function (groupe) {
    var tiroirs = $$('details', groupe);
    var bouger = function (d, ouvrir) {
      var s = $('summary', d), r = $('.reponse', d);
      if (d._anim) d._anim.cancel();
      var depart = d.offsetHeight;
      if (ouvrir) d.open = true;
      var fin = ouvrir ? d.scrollHeight : s.offsetHeight;
      d._anim = d.animate({ height: [depart + 'px', fin + 'px'] }, { duration: 480, easing: 'cubic-bezier(.16, 1, .3, 1)' });
      if (r) r.animate(ouvrir ? { opacity: [0, 1], transform: ['translateY(-.6rem)', 'none'] } : { opacity: [1, 0] }, { duration: ouvrir ? 520 : 220, easing: 'ease-out', fill: 'backwards' });
      d._anim.onfinish = function () { d._anim = null; if (!ouvrir) d.open = false; };
    };
    tiroirs.forEach(function (d) {
      $('summary', d).addEventListener('click', function (e) {
        e.preventDefault();
        var ouvrir = !d.open || (d._anim && !d._ouvre);
        d._ouvre = ouvrir;
        if (ouvrir) tiroirs.forEach(function (x) { if (x !== d && x.open) { x._ouvre = false; bouger(x, false); } });
        bouger(d, ouvrir);
      });
    });
  });

  /* ---------- Pièces animées (suites d'images) ---------- */
  function Suite(boite) {
    var n = +boite.dataset.n, base = boite.dataset.suite, images = [], toile = document.createElement('canvas'), ctx = toile.getContext('2d');
    var self = this, courant = -1;
    toile.width = 720; toile.height = 960; toile.setAttribute('aria-hidden', 'true');
    self.n = n; self.prete = false; self.voulu = 0;
    self.montrer = function (i) {
      self.voulu = i; i = borne(Math.round(i), 0, n - 1);
      if (!self.prete || i === courant) return;
      courant = i; ctx.clearRect(0, 0, 720, 960); ctx.drawImage(images[i], 0, 0, 720, 960);
    };
    self.charger = function () {
      return Promise.all(Array.from({ length: n }, function (_, i) {
        return new Promise(function (ok, non) {
          var im = new Image(); im.onload = function () { ok(im); }; im.onerror = non;
          im.src = base.replace('%', (i < 10 ? '0' : '') + i);
        });
      })).then(function (l) { images = l; self.prete = true; $('img', boite).after(toile); self.montrer(self.voulu); boite.classList.add('prete'); });
    };
  }
  var apresChargement = function (f) { if (document.readyState === 'complete') f(); else window.addEventListener('load', f); };

  /* Accueil : le piston se démonte à l'arrivée, puis se remonte au défilement.
     Le défilement pilote la pièce dans tous les cas : c'est le visiteur qui la bouge.
     Seule l'animation d'arrivée est retirée si le système demande moins d'animations. */
  var accueil = $('[data-role="piston"]');
  if (accueil) {
    var sp = new Suite(accueil), section = accueil.closest('section'), intro = calme.matches ? 0 : 1, feux = $$('.engagements li', section);
    var place = function () {
      var r = section.getBoundingClientRect(), course = r.height - window.innerHeight * .75;
      var p = window.innerWidth >= 1100 ? borne(-(r.top - 84) / Math.max(200, r.height - window.innerHeight + 84), 0, 1)
                                       : borne((window.innerHeight * .28 - accueil.getBoundingClientRect().top) / (window.innerHeight * .45), 0, 1);
      sp.montrer(Math.max(p, intro) * (sp.n - 1));
      feux.forEach(function (li, i) { li.classList.toggle('allume', p > .06 + i * .27); });
    };
    apresChargement(function () {
      sp.charger().then(function () { place(); if (calme.matches) return; quandVisible(accueil, function () {
        var t0 = performance.now();
        (function pas(t) {
          var k = borne((t - t0) / 1300, 0, 1); intro = Math.pow(1 - k, 3); place();
          if (k < 1) requestAnimationFrame(pas);
        })(t0);
      }); }, function () {});
    });
    window.addEventListener('scroll', function () { requestAnimationFrame(place); }, { passive: true });
  }

  /* Moteur : le vilebrequin tourne avec le défilement, ou à la main. */
  var moteur = $('[data-role="moteur"]');
  if (moteur) {
    var sm = new Suite(moteur), angle = 0, elan = 0, tourne = false, dernierY = window.scrollY;
    var boucle = function () {
      angle += elan; elan *= .94;
      sm.montrer(((Math.round(angle) % sm.n) + sm.n) % sm.n);
      if (Math.abs(elan) > .02) requestAnimationFrame(boucle); else tourne = false;
    };
    var pousser = function (v) { elan = borne(elan + v, -1.1, 1.1); if (!tourne && sm.prete) { tourne = true; requestAnimationFrame(boucle); } };
    apresChargement(function () { sm.charger().then(function () { if (!calme.matches) pousser(1.1); }, function () {}); });
    window.addEventListener('scroll', function () { var y = window.scrollY; pousser((y - dernierY) * .004); dernierY = y; }, { passive: true });
    var bm = $('button', moteur) || moteur, px = null;
    bm.addEventListener('pointerdown', function (e) { px = e.clientX; bm.setPointerCapture(e.pointerId); });
    bm.addEventListener('pointermove', function (e) { if (px === null) return; pousser((e.clientX - px) * .02); px = e.clientX; });
    ['pointerup', 'pointercancel'].forEach(function (n) { bm.addEventListener(n, function () { px = null; }); });
    bm.addEventListener('click', function () { if (calme.matches) { angle += 5; sm.montrer(angle % sm.n); } else pousser(.9); });
  }

  /* Suspension : appuyer comprime l'amortisseur et le titre avec lui. */
  var amorto = $('[data-role="amortisseur"]');
  if (amorto) {
    var sa = new Suite(amorto), x = 0, v = 0, appui = 0, vivant = false, t1 = 0;
    var ressort = function (t) {
      var dt = Math.min(.03, (t - t1) / 1000 || .016); t1 = t;
      for (var i = 0; i < 4; i++) { var a = 210 * (appui - x) - (v < 0 ? 7 : 11) * v; v += a * dt / 4; x += v * dt / 4; }
      sa.montrer(borne(x, 0, 1) * (sa.n - 1));
      if (h1) h1.style.transform = 'scaleY(' + (1 - .42 * borne(x, -.25, 1)).toFixed(4) + ')';
      if (Math.abs(v) > .004 || Math.abs(x - appui) > .002) requestAnimationFrame(ressort); else vivant = false;
    };
    var bouger = function (c) {
      appui = c;
      if (calme.matches) { x = c; sa.montrer(c * (sa.n - 1)); return; }
      if (!vivant) { vivant = true; t1 = performance.now(); requestAnimationFrame(ressort); }
    };
    apresChargement(function () { sa.charger().then(function () { if (!calme.matches) { bouger(.75); setTimeout(function () { bouger(0); }, 260); } }, function () {}); });
    var ba = $('button', amorto);
    ba.addEventListener('pointerdown', function () { bouger(1); });
    ['pointerup', 'pointercancel', 'pointerleave', 'blur'].forEach(function (n) { ba.addEventListener(n, function () { bouger(0); }); });
    ba.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); bouger(1); } });
    ba.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') bouger(0); });
    ba.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    if (!calme.matches) {
      var y0 = window.scrollY;
      window.addEventListener('scroll', function () {
        var d = window.scrollY - y0; y0 = window.scrollY;
        if (window.scrollY < window.innerHeight && appui === 0) { v += borne(Math.abs(d) * .035, 0, 1.2); bouger(0); }
      }, { passive: true });
    }
  }

  /* ---------- Bandes de l'accueil ---------- */
  var bandes = $$('.bande');
  if (bandes.length) {
    var ouvrir = function (b) { bandes.forEach(function (o) { o.classList.toggle('ouverte', o === b); }); };
    bandes.forEach(function (b) {
      b.addEventListener('pointerenter', function () { ouvrir(b); });
      b.addEventListener('focus', function () { ouvrir(b); });
    });
    ouvrir(bandes[0]);
  }

  /* ---------- Entretien : symptômes ---------- */
  var liste = $('.symptomes [role="tablist"]');
  if (liste) {
    var onglets = $$('[role="tab"]', liste);
    var choisir = function (o, focus) {
      onglets.forEach(function (t) {
        var oui = t === o; t.setAttribute('aria-selected', String(oui)); t.tabIndex = oui ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !oui;
      });
      if (focus) o.focus();
    };
    onglets.forEach(function (o, i) {
      o.addEventListener('click', function () {
        choisir(o);
        if (window.innerWidth < 900) document.getElementById(o.getAttribute('aria-controls')).scrollIntoView({ block: 'center', behavior: calme.matches ? 'auto' : 'smooth' });
      });
      o.addEventListener('keydown', function (e) {
        var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (d) { e.preventDefault(); choisir(onglets[(i + d + onglets.length) % onglets.length], true); }
      });
    });
    choisir(onglets[0]);
  }

  /* ---------- Optimisation : banc d'essai ----------
     Modèle volontairement simple : une masse, un ressort, un
     amortisseur, une bosse. Il montre le sens des réglages. */
  var banc = $('.banc');
  if (banc) {
    var toile = $('canvas', banc), c2 = toile.getContext('2d'), champs = {}, trace = [], tete = 0, debut = 0, anime = false, visible = false;
    ['poids', 'precharge', 'compression', 'detente'].forEach(function (k) { champs[k] = $('#b-' + k); });
    var bosse = function (t) { return t > .25 && t < .47 ? .05 * Math.sin(Math.PI * (t - .25) / .22) : 0; };
    var calculer = function () {
      var poids = +champs.poids.value, pre = +champs.precharge.value, cp = +champs.compression.value, dt_ = +champs.detente.value;
      var m = 62 + .62 * poids, k = 24000, w = 2 * Math.sqrt(k * m);
      var zc = .85 * Math.pow(.11, cp / 20), zd = 2.4 * Math.pow(.04, dt_ / 20);
      var sag = m * 9.81 / k * 1000 - pre + 6, y = 0, vy = 0, dt = .001, z0 = 0; trace = [];
      for (var i = 0; i < 2600; i++) {
        var t = i * dt, z = bosse(t), vz = (z - z0) / dt, rel = vy - vz; z0 = z;
        var a = (k * (z - y) - (rel < 0 ? zc : zd) * w * rel) / m; vy += a * dt; y += vy * dt;
        if (i % 8 === 0) trace.push([t, y, z]);
      }
      $('#o-poids').textContent = poids + ' kg'; $('#o-precharge').textContent = '+' + pre + ' mm';
      $('#o-compression').textContent = cp + ' clics'; $('#o-detente').textContent = dt_ + ' clics';
      var titre, texte;
      if (sag > 45) { titre = 'La moto s’affaisse trop'; texte = 'Enfoncement d’environ ' + Math.round(sag) + ' mm avec le pilote. Ajoutez de la précharge ; si cela ne suffit pas, c’est le ressort qu’il faut changer.'; }
      else if (sag < 28) { titre = 'La moto est perchée'; texte = 'Enfoncement d’environ ' + Math.round(sag) + ' mm seulement. La roue ne peut plus descendre dans les creux : retirez de la précharge.'; }
      else if (zd < .34) { titre = 'Elle rebondit'; texte = 'Après la bosse, la moto remonte et redescend plusieurs fois. La détente est trop ouverte : fermez-la de quelques clics.'; }
      else if (zd > 1.1) { titre = 'Elle reste tassée'; texte = 'Les suspensions n’ont pas fini de remonter quand la bosse suivante arrive. La détente est trop fermée : ouvrez-la de quelques clics.'; }
      else if (cp < 5) { titre = 'Elle tape'; texte = 'Le choc passe directement au pilote. La compression est trop fermée : ouvrez-la de quelques clics.'; }
      else if (cp > 16) { titre = 'Elle plonge'; texte = 'Les suspensions encaissent trop vite et arrivent en butée au freinage. La compression est trop ouverte : fermez-la.'; }
      else { titre = 'Bien réglée'; texte = 'Les suspensions absorbent la bosse, remontent une fois et se posent. Enfoncement d’environ ' + Math.round(sag) + ' mm avec le pilote.'; }
      $('.verdict strong', banc).textContent = titre; $('.verdict span', banc).textContent = texte;
    };
    var dessiner = function () {
      var r = toile.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      if (toile.width !== Math.round(r.width * d)) { toile.width = Math.round(r.width * d); toile.height = Math.round(r.height * d); }
      var W = r.width, H = r.height, sol = H * .80, ligne = H * .40, ex = (W - 48) / 2.6, ey = H * 3.4, corps = getComputedStyle(document.body).fontFamily;
      c2.setTransform(d, 0, 0, d, 0, 0); c2.clearRect(0, 0, W, H);
      c2.strokeStyle = '#3a3a3e'; c2.lineWidth = 2; c2.setLineDash([2, 9]); c2.beginPath(); c2.moveTo(0, ligne); c2.lineTo(W, ligne); c2.stroke(); c2.setLineDash([]);
      c2.fillStyle = '#232325'; c2.beginPath(); c2.moveTo(0, H); trace.forEach(function (p) { c2.lineTo(p[0] * ex, sol - p[2] * ey * .9); }); c2.lineTo(W, sol); c2.lineTo(W, H); c2.fill();
      var fin = Math.floor(tete * (trace.length - 1)), p = trace[fin];
      c2.lineJoin = 'round'; c2.strokeStyle = '#4a4a4e'; c2.lineWidth = 3; c2.beginPath(); trace.forEach(function (q, i) { c2[i ? 'lineTo' : 'moveTo'](q[0] * ex, ligne - q[1] * ey); }); c2.stroke();
      c2.strokeStyle = '#ffffff'; c2.lineWidth = 7; c2.beginPath(); for (var i = 0; i <= fin; i++) c2[i ? 'lineTo' : 'moveTo'](trace[i][0] * ex, ligne - trace[i][1] * ey); c2.stroke();
      /* roue, ressort, masse */
      var X = p[0] * ex, ry = Math.min(30, H * .07), yr = sol - p[2] * ey * .9 - ry, ym = ligne - p[1] * ey;
      c2.strokeStyle = '#f0ab1f'; c2.lineWidth = 5; c2.beginPath(); c2.moveTo(X, ym + 12);
      for (var j = 0; j <= 9; j++) c2.lineTo(X + (j === 0 || j === 9 ? 0 : (j % 2 ? 13 : -13)), ym + 14 + (yr - ry * .2 - ym - 16) * j / 9); c2.stroke();
      c2.fillStyle = '#0b0b0c'; c2.strokeStyle = '#fff'; c2.lineWidth = 6; c2.beginPath(); c2.arc(X, yr, ry - 3, 0, 7); c2.fill(); c2.stroke();
      c2.fillStyle = '#f0ab1f'; c2.fillRect(X - 30, ym - 13, 60, 26);
      c2.fillStyle = '#c9c9cc'; c2.font = '16px ' + corps; c2.fillText('Mouvement de la moto', 20, 32); c2.fillText('La route, avec une bosse', 20, H - 18);
    };
    var jouer = function (t) {
      tete = calme.matches ? 1 : borne((t - debut) / 2900, 0, 1); dessiner();
      if (tete < 1 && visible) requestAnimationFrame(jouer); else anime = false;
    };
    var relancer = function () { debut = performance.now(); if (!anime) { anime = true; requestAnimationFrame(jouer); } };
    var maj = function () { calculer(); relancer(); };
    Object.keys(champs).forEach(function (k) { champs[k].addEventListener('input', maj); });
    $('.rejouer', banc).addEventListener('click', relancer);
    $('.regler', banc).addEventListener('click', function () {
      var p = +champs.poids.value, base = (62 + .62 * p) * 9.81 / 24 + 6;
      champs.precharge.value = Math.round(borne(base - 36, 0, 20)); champs.compression.value = 10; champs.detente.value = 8; maj();
    });
    calculer(); visible = true; tete = 1;
    var premiere = new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) relancer(); }, { threshold: .25 });
    premiere.observe(toile); window.addEventListener('resize', dessiner); police.then(dessiner); dessiner();
  }

  /* ---------- Formulaire de contact ---------- */
  var form = $('#demande');
  if (form) {
    var prestation = $('#f-prestation'), blocSusp = $('.pour-suspension'), retour = $('.retour', form), besoin = $('#f-besoin');
    var params = new URLSearchParams(location.search);
    if (params.get('p')) { var op = $('option[data-p~="' + CSS.escape(params.get('p')) + '"]', prestation); if (op) op.selected = true; }
    if (params.get('note')) besoin.value = params.get('note').slice(0, 300) + '.\n';
    var majSusp = function () { blocSusp.hidden = !prestation.selectedOptions[0].hasAttribute('data-susp'); };
    prestation.addEventListener('change', majSusp); majSusp();
    var regles = [
      ['f-nom', 'nom', function (v) { return v ? '' : 'Indiquez votre nom.'; }],
      ['f-tel', 'téléphone', function (v) { return !v ? 'Indiquez un numéro pour que Thierry puisse vous rappeler.' : /^[+\d][\d\s.\-()]{7,}$/.test(v) ? '' : 'Vérifiez le numéro, par exemple 0692 12 34 56.'; }],
      ['f-email', 'email', function (v) { return !v ? 'Indiquez votre email pour recevoir la réponse de l’atelier.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Vérifiez l’adresse, par exemple nom@exemple.re.'; }],
      ['f-besoin', 'demande', function (v) { return v ? '' : 'Décrivez votre demande en quelques mots.'; }]
    ];
    var verifier = function (r) {
      var c = document.getElementById(r[0]), msg = r[2](c.value.trim());
      document.getElementById(r[0] + '-e').textContent = msg;
      if (msg) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
      return msg;
    };
    regles.forEach(function (r) {
      var c = document.getElementById(r[0]);
      c.addEventListener('blur', function () { if (c.value.trim() || c.hasAttribute('aria-invalid')) verifier(r); });
      c.addEventListener('input', function () { if (c.hasAttribute('aria-invalid')) verifier(r); });
    });
    var message = function () {
      var d = new FormData(form), val = function (k) { return (d.get(k) || '').toString().trim(); }, l = [];
      var ajouter = function (n, k) { if (val(k)) l.push(n + ' : ' + val(k)); };
      ajouter('Nom', 'nom'); ajouter('Téléphone', 'telephone'); ajouter('Email', 'email'); ajouter('Prestation', 'prestation'); ajouter('Moto', 'moto');
      if (!blocSusp.hidden) { ajouter('Poids équipé', 'poids'); ajouter('Niveau', 'niveau'); ajouter('Terrain', 'terrain'); }
      l.push('', val('besoin')); return { sujet: 'Demande de contact : ' + (val('prestation') || 'moto'), corps: l.join('\n') };
    };
    var dire = function (t, ok) { retour.textContent = t; retour.classList.toggle('ok', !!ok); };
    var envoi = form.getAttribute('data-envoi'), bouton = $('button[type="submit"]', form), enCours = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (enCours) return;
      var faux = regles.filter(verifier);
      if (faux.length) { dire(faux.length === 1 ? 'Un champ est à corriger : ' + faux[0][1] + '.' : faux.length + ' champs sont à corriger : ' + faux.map(function (r) { return r[1]; }).join(', ') + '.'); document.getElementById(faux[0][0]).focus(); return; }
      var m = message(), d = new FormData(form), courriel = (d.get('email') || '').toString().trim();
      if (blocSusp.hidden) ['poids', 'niveau', 'terrain'].forEach(function (k) { d.delete(k); });
      if (!d.get('prestation')) d.set('prestation', 'Je ne sais pas encore');
      d.set('_subject', m.sujet); d.set('_template', 'table'); d.set('_captcha', 'false');
      if (courriel) d.set('_replyto', courriel);
      enCours = true; bouton.disabled = true; form.setAttribute('aria-busy', 'true'); dire('Envoi en cours…');
      fetch(envoi, { method: 'POST', body: d, headers: { Accept: 'application/json' } })
        .then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false || j.success === 'false') throw new Error('refus'); });
        })
        .then(function () {
          form.reset(); majSusp();
          dire('Merci, votre demande est bien partie.\nThierry vous recontacte au numéro indiqué.', true);
        }, function () {
          dire('L’envoi n’a pas abouti. Vérifiez votre connexion et réessayez, ou appelez le +262\u00a0692\u00a035\u00a027\u00a034.');
        })
        .then(function () { enCours = false; bouton.disabled = false; form.removeAttribute('aria-busy'); });
    });
  }
})();
