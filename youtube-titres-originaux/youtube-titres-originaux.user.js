// ==UserScript==
// @name        YouTube : titres anglais en version originale
// @namespace   Violentmonkey Scripts
// @version     1.0.0
// @description YouTube traduit automatiquement les titres des vidéos dans la langue du compte. Ce script remet le titre original quand il est en anglais, et laisse la traduction française pour les autres langues.
// @author      Mik
// @match       https://www.youtube.com/*
// @grant       none
// @run-at      document-idle
// @noframes
// @downloadURL https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/youtube-titres-originaux/youtube-titres-originaux.user.js
// @updateURL   https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/youtube-titres-originaux/youtube-titres-originaux.user.js
// ==/UserScript==
// Mise à jour : installer depuis le lien @downloadURL ci-dessus (pas depuis un
// fichier local, que Violentmonkey ne relit jamais). Une version n'est prise
// que si @version augmente. Recharger ensuite les onglets déjà ouverts.

(function () {
  'use strict';

  // La page ne dit nulle part dans quelle langue la vidéo a été publiée ni
  // quel était son titre : elle ne contient que la traduction. Le service
  // oEmbed de YouTube, lui, rend toujours le titre original (vérifié le
  // 2026-12-21). On le lui demande pour chaque vidéo affichée, une fois.

  const originaux = new Map();   // id de vidéo → titre original (null si inconnu)
  const enCours = new Map();     // id → promesse
  const file = [];
  let actives = 0;
  const MAX_ACTIVES = 6;

  function lancer() {
    while (actives < MAX_ACTIVES && file.length) {
      const {id, ok} = file.shift();
      actives++;
      fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`)
        .then(r => (r.ok ? r.json() : null))
        .then(d => (d && typeof d.title === 'string' ? d.title : null), () => null)
        .then(t => { originaux.set(id, t); enCours.delete(id); ok(t); actives--; lancer(); });
    }
  }

  function titreOriginal(id) {
    if (originaux.has(id)) return Promise.resolve(originaux.get(id));
    if (!enCours.has(id)) enCours.set(id, new Promise(ok => { file.push({id, ok}); lancer(); }));
    return enCours.get(id);
  }

  // ---- Le titre original est-il en anglais ? ----
  // Les titres sont courts : on compte les petits mots de chaque langue.
  // Un titre sans indice (« Tesla Q4 2026 ») passe pour anglais s'il n'a ni
  // accent ni alphabet non latin : la différence est alors minime de toute façon.
  const mots = s => new Set(s.split(' '));
  const ANGLAIS = mots("the and of to for with is are was were be been this that these those it it's its you you're your i i'm my me we our they their he she his her how why what when where who which will would can can't could should not don't doesn't just all about from by has have had does did here there than then into out up get got every ever more most new now only over after before really very why's what's here's there's isn't aren't won't");
  const AUTRES = mots(
    // français
    "le la les des du un une et est pour dans avec sur pas qui que ce cette ces mon ma mes vous nous il elle ils au aux son sa ses leur c'est n'est j'ai qu'il " +
    // espagnol
    "el los las del y es por para con una lo como más pero muy este esta sus está " +
    // allemand
    "der die das und ist nicht mit ein eine für auf ich wie zu den dem des wir sie es auch " +
    // italien
    "il di che è per non gli della delle sono uno questo come " +
    // portugais
    "o os da do das dos em não com uma você é " +
    // néerlandais
    "het een en van niet voor met op ik zijn"
  );

  function estAnglais(titre) {
    const lettres = titre.match(/\p{L}/gu) || [];
    if (lettres.some(l => !/\p{Script=Latin}/u.test(l))) return false;   // cyrillique, arabe, japonais…
    const liste = titre.toLowerCase().replace(/[’`]/g, "'").match(/[\p{L}']+/gu) || [];
    let en = 0, autre = 0, accents = 0;
    for (const m of liste) {
      const w = m.replace(/^'+|'+$/g, '');
      if (ANGLAIS.has(w)) en++;
      if (AUTRES.has(w)) autre++;
      if (/[^a-z']/.test(w)) accents++;
    }
    if (en || autre) return en > autre + accents / 2;
    return accents === 0;
  }

  // ---- Où sont les titres ----
  const idDe = href => {
    if (!href) return null;
    const m = href.match(/[?&]v=([\w-]{11})/) || href.match(/\/shorts\/([\w-]{11})/);
    return m && m[1];
  };

  // Rend [{id, texte (l'élément qui porte le texte), extras (éléments dont
  // les attributs title/aria-label citent le titre)}].
  function cibles() {
    const out = [];
    const vus = new Set();
    const ajouter = (id, texte, extras) => {
      if (!id || !texte || vus.has(texte)) return;
      vus.add(texte);
      out.push({id, texte, extras});
    };

    // Grilles (accueil, chaînes), suggestions, Shorts : <h3><a href><span>.
    for (const a of document.querySelectorAll('h3 a[href*="/watch?v="], h3 a[href^="/shorts/"]')) {
      if (a.id === 'video-title') continue;   // traité plus bas
      const id = idDe(a.getAttribute('href'));
      // Une playlist a aussi un lien /watch?v=… : son titre n'est pas celui de la vidéo.
      const lockup = a.closest('yt-lockup-view-model');
      if (lockup && !lockup.querySelector(`[class*="content-id-${id}"]`)) continue;
      const span = a.querySelector('span[role="text"]') || a;
      ajouter(id, span, [a, a.closest('h3')]);
    }

    // Recherche, playlists, anciennes grilles : #video-title.
    for (const el of document.querySelectorAll('#video-title')) {
      const a = el.closest('a[href]') || (el.matches('a') ? el : null);
      const id = idDe(a && a.getAttribute('href'));
      const texte = el.querySelector('yt-formatted-string') || el;
      ajouter(id, texte, [el, a]);
    }

    // Page de la vidéo.
    if (location.pathname === '/watch') {
      const id = new URLSearchParams(location.search).get('v');
      for (const el of document.querySelectorAll(
        'ytd-watch-metadata h1 yt-formatted-string, ' +
        'ytd-video-primary-info-renderer h1 yt-formatted-string, ' +
        'yt-video-title-header-view-model h2 span, ' +
        'yt-player-overlay-video-details-renderer h2 span, ' +
        '.ytp-title-link'
      )) ajouter(id, el, [el]);
    }
    return out;
  }

  // ---- Remplacement ----
  function remplacer({id, texte, extras}, original) {
    const actuel = texte.textContent.trim();
    if (!original || !actuel || actuel === original) return;
    if (!estAnglais(original)) return;   // autre langue : la traduction reste
    texte.textContent = original;
    for (const e of extras) {
      if (!e) continue;
      for (const attr of ['title', 'aria-label']) {
        const v = e.getAttribute(attr);
        if (v && v.includes(actuel)) e.setAttribute(attr, v.replace(actuel, original));
      }
    }
    if (location.pathname === '/watch' && id === new URLSearchParams(location.search).get('v')
        && document.title.includes(actuel)) {
      document.title = document.title.replace(actuel, original);
    }
  }

  function passer() {
    for (const c of cibles()) {
      if (originaux.has(c.id)) { remplacer(c, originaux.get(c.id)); continue; }
      // Réponse reçue : on repasse sur toute la page (l'élément a pu servir
      // entre-temps à une autre vidéo, la recherche des cibles le dira).
      titreOriginal(c.id).then(planifier);
    }
  }

  // YouTube réécrit ses titres à chaque navigation et en recyclant les
  // vignettes : on repasse dès que la page bouge, au plus deux fois par seconde.
  let prevu = null;
  const planifier = () => { if (!prevu) prevu = setTimeout(() => { prevu = null; passer(); }, 500); };
  new MutationObserver(planifier).observe(document.documentElement,
    {childList: true, subtree: true, characterData: true});
  document.addEventListener('yt-navigate-finish', planifier);
  passer();
})();
