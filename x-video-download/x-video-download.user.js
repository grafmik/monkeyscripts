// ==UserScript==
// @name        X : télécharger les vidéos
// @namespace   Violentmonkey Scripts
// @version     1.0.1
// @downloadURL https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/x-video-download/x-video-download.user.js
// @updateURL   https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/x-video-download/x-video-download.user.js
//
// @match       https://x.com/*
// @match       https://twitter.com/*
// @run-at      document-idle
// @noframes
// @grant       GM_xmlhttpRequest
// @connect     cdn.syndication.twimg.com
// @connect     video.twimg.com
//
// @author      Mik
// @description Ajoute un bouton « télécharger » en haut à droite de chaque vidéo (et GIF) des posts X : un clic enregistre le MP4 dans la meilleure qualité disponible, nommé compte_numéro-du-post.mp4.
// ==/UserScript==
// Mise à jour : installer depuis le lien @downloadURL ci-dessus (pas depuis un
// fichier local, que Violentmonkey ne relit jamais). Il revérifie ce lien chaque
// jour ; pour forcer : tableau de bord → « Vérifier les mises à jour ». Une
// version n'est prise que si @version augmente. Recharger ensuite les onglets
// déjà ouverts : ils gardent l'ancienne version.

(() => {
  'use strict';

  // ---------- D'où viennent les fichiers ----------
  // La vidéo affichée par X est découpée en morceaux (HLS, src « blob: ») :
  // inutilisable telle quelle. Mais X publie, pour chaque post, la liste de ses
  // MP4 complets dans toutes les qualités : c'est le service des tweets intégrés
  // (cdn.syndication.twimg.com), public, le même que pour tous les connectés ou
  // non. x.com n'a pas le droit de le lire (CORS, CSP) : on passe par
  // GM_xmlhttpRequest, d'où les @connect. Le MP4 lui-même est sur video.twimg.com.
  const API = 'https://cdn.syndication.twimg.com/tweet-result';
  const TAG = '[x-video-download]';

  // Jeton attendu par le service, calculé comme le fait le widget officiel
  const jeton = id => ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, '');

  const requete = (url, type, surProgres) => new Promise((ok, ko) => {
    GM_xmlhttpRequest({
      url, method: 'GET', responseType: type,
      onprogress: surProgres,
      onload: r => (r.status >= 200 && r.status < 300) ? ok(r.response) : ko(new Error('HTTP ' + r.status)),
      onerror: () => ko(new Error('réseau')),
      ontimeout: () => ko(new Error('délai dépassé')),
    });
  });

  // Un appel par post, gardé en mémoire le temps de la page
  const cachePosts = new Map();
  function lirePost(id) {
    if (!cachePosts.has(id)) {
      const p = requete(`${API}?id=${id}&token=${jeton(id)}&lang=fr`, 'json')
        .then(d => typeof d === 'string' ? JSON.parse(d) : d);
      p.catch(() => cachePosts.delete(id));   // un échec pourra être retenté
      cachePosts.set(id, p);
    }
    return cachePosts.get(id);
  }

  // ---------- Relier une <video> de la page à ses MP4 ----------
  // L'image d'attente (poster) de la vidéo et la vignette du média portent la
  // même clé : …/amplify_video_thumb/<id>/img/<CLÉ>.jpg, …/media/<CLÉ>.jpg,
  // …/tweet_video_thumb/<CLÉ>.jpg (GIF).
  const cleImage = url => {
    try { return new URL(url, location.href).pathname.split('/').pop().replace(/\.\w+$/, ''); }
    catch (e) { return ''; }
  };

  function videosDuPost(d) {
    const liste = [];
    const ajouter = (post, cite) => {
      if (!post) return;
      for (const m of post.mediaDetails || []) {
        const mp4 = (m.video_info?.variants || []).filter(v => v.content_type === 'video/mp4');
        if (!mp4.length) continue;
        mp4.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));   // meilleure qualité d'abord
        liste.push({
          cle: cleImage(m.media_url_https),
          url: mp4[0].url,
          compte: post.user?.screen_name || 'x',
          idPost: post.id_str,
          cite,
        });
      }
    };
    ajouter(d, false);
    ajouter(d.quoted_tweet, true);
    return liste;
  }

  // Numéro du post qui contient la vidéo : le lien permanent de l'<article>
  // (celui qui porte l'heure), sinon le premier lien /compte/status/<id>.
  function idDuPost(article) {
    const liens = [...article.querySelectorAll('a[href*="/status/"]')]
      .map(a => ({a, m: (a.getAttribute('href') || '').match(/^\/[^/]+\/status\/(\d+)\/?$/)}))
      .filter(x => x.m);
    const permalien = liens.find(x => x.a.querySelector('time')) || liens[0];
    if (permalien) return permalien.m[1];
    const ici = location.pathname.match(/\/status\/(\d+)/);
    return ici ? ici[1] : null;
  }

  // ---------- Le bouton ----------
  const ICONE = 'M12 3v11.17l-4.59-4.58L6 11l6 6 6-6-1.41-1.41L13 14.17V3h-2zM5 19h14v2H5z';
  function creerBouton() {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = 'Télécharger la vidéo';
    b.setAttribute('aria-label', 'Télécharger la vidéo');
    Object.assign(b.style, {
      position: 'absolute', top: '8px', right: '8px', zIndex: '5',
      minWidth: '34px', height: '34px', padding: '0 8px', border: '0', borderRadius: '17px',
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px',
      background: 'rgba(15,20,25,.75)', color: '#fff', cursor: 'pointer',
      font: '700 12px/1 -apple-system, system-ui, sans-serif', fontVariantNumeric: 'tabular-nums',
      backdropFilter: 'blur(4px)', transition: 'background .15s',
    });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '18'); svg.setAttribute('height', '18');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', ICONE); p.setAttribute('fill', 'currentColor');
    svg.appendChild(p);
    // Vide au repos : masqué, sinon l'écart du flex décale la flèche vers la gauche.
    const texte = document.createElement('span');
    texte.style.display = 'none';
    b.append(svg, texte);
    b.addEventListener('mouseenter', () => { if (!b.dataset.etat) b.style.background = 'rgba(29,155,240,.9)'; });
    b.addEventListener('mouseleave', () => { if (!b.dataset.etat) b.style.background = 'rgba(15,20,25,.75)'; });
    return {b, texte};
  }

  const tailleMo = o => (o / 1048576).toFixed(o < 10485760 ? 1 : 0).replace('.', ',') + ' Mo';

  async function telecharger(video, article, ui) {
    if (ui.b.dataset.etat === 'cours') return;
    const etat = (e, texte, fond, titre) => {
      ui.b.dataset.etat = e; ui.texte.textContent = texte;
      ui.texte.style.display = texte ? '' : 'none';
      ui.b.style.background = fond; if (titre) ui.b.title = titre;
    };
    etat('cours', '…', 'rgba(29,155,240,.9)');
    try {
      const id = idDuPost(article);
      if (!id) throw new Error('numéro du post introuvable');
      const videos = videosDuPost(await lirePost(id));
      if (!videos.length) throw new Error('aucune vidéo dans les données du post');
      const cle = cleImage(video.poster || '');
      const cible = videos.find(v => cle && v.cle === cle) || (videos.length === 1 ? videos[0] : null);
      if (!cible) throw new Error('vidéo non reconnue parmi ' + videos.length);
      const memes = videos.filter(v => v.idPost === cible.idPost);
      const rang = memes.length > 1 ? '_' + (memes.indexOf(cible) + 1) : '';
      const nom = `${cible.compte}_${cible.idPost}${rang}.mp4`;

      const blob = await requete(cible.url, 'blob', ev => {
        if (ev.lengthComputable && ev.total) etat('cours', Math.floor(100 * ev.loaded / ev.total) + ' %', 'rgba(29,155,240,.9)');
      });
      const lien = document.createElement('a');
      lien.href = URL.createObjectURL(blob);
      lien.download = nom;
      document.body.appendChild(lien);
      lien.click();
      lien.remove();
      setTimeout(() => URL.revokeObjectURL(lien.href), 60000);
      etat('fait', '', 'rgba(0,186,124,.9)', `Téléchargée : ${nom} (${tailleMo(blob.size)})`);
      setTimeout(() => { delete ui.b.dataset.etat; ui.b.style.background = 'rgba(15,20,25,.75)'; }, 2500);
    } catch (e) {
      console.warn(TAG, e);
      etat('erreur', '!', 'rgba(244,33,46,.9)', 'Échec : ' + e.message + ' (cliquer pour réessayer)');
      setTimeout(() => { delete ui.b.dataset.etat; }, 100);
    }
  }

  // Le bouton se pose sur le conteneur de la vidéo : le premier ancêtre qui a
  // à peu près sa taille. Il porte position: relative au besoin.
  function conteneurDe(video) {
    const rv = video.getBoundingClientRect();
    let el = video.parentElement, choix = el;
    for (let i = 0; el && i < 8; i++, el = el.parentElement) {
      if (el.tagName === 'ARTICLE') break;
      const r = el.getBoundingClientRect();
      if (Math.abs(r.width - rv.width) > 4 || Math.abs(r.height - rv.height) > 60) break;
      choix = el;
    }
    return choix;
  }

  // X redessine souvent ses lecteurs : on garde le bouton de chaque vidéo et on
  // le repose s'il a été retiré de la page.
  const boutons = new WeakMap();
  function equiper(video) {
    if (boutons.get(video)?.isConnected) return;
    const article = video.closest('article');
    if (!article) return;
    if (!video.getBoundingClientRect().width) return;   // pas encore affichée : on repassera
    const boite = conteneurDe(video);
    if (getComputedStyle(boite).position === 'static') boite.style.position = 'relative';
    const ui = creerBouton();
    // Sur le bouton lui-même (pas en capture sur la page) : le clic ne doit ni
    // ouvrir le post, ni mettre la vidéo en pause, ni passer en plein écran.
    for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'dblclick', 'touchstart']) {
      ui.b.addEventListener(t, e => e.stopPropagation());
    }
    ui.b.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      telecharger(video, article, ui);
    });
    boite.appendChild(ui.b);
    boutons.set(video, ui.b);
  }

  let prevu = false;
  const parcourir = () => {
    prevu = false;
    document.querySelectorAll('article video').forEach(equiper);
  };
  new MutationObserver(() => {
    if (!prevu) { prevu = true; setTimeout(parcourir, 300); }
  }).observe(document.body, {childList: true, subtree: true});
  parcourir();
})();
