// ==UserScript==
// @name        YouTube : bouton « Tout lire » sur une chaîne
// @namespace   Violentmonkey Scripts
// @version     1.0.0
// @description Ajoute un bouton « Tout lire » sur les onglets Vidéos, Shorts et En direct d'une chaîne : il lance toutes les vidéos de l'onglet à la suite, de la plus récente à la plus ancienne.
// @author      Mik
// @match       https://www.youtube.com/*
// @grant       none
// @run-at      document-idle
// @noframes
// @downloadURL https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/youtube-tout-lire/youtube-tout-lire.user.js
// @updateURL   https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/youtube-tout-lire/youtube-tout-lire.user.js
// ==/UserScript==
// Mise à jour : installer depuis le lien @downloadURL ci-dessus (pas depuis un
// fichier local, que Violentmonkey ne relit jamais). Une version n'est prise
// que si @version augmente. Recharger ensuite les onglets déjà ouverts.

(function () {
  'use strict';

  // Chaque chaîne (UCxxxx) a des playlists automatiques de ses mises en ligne :
  // UULFxxxx = onglet Vidéos, UUSHxxxx = Shorts, UULVxxxx = En direct.
  const PREFIXES = { videos: 'UULF', shorts: 'UUSH', streams: 'UULV' };
  const ID = 'yt-tout-lire';

  function onglet() {
    const m = location.pathname.match(/^\/(?:@[^/]+|channel\/[^/]+|c\/[^/]+|user\/[^/]+)\/(videos|shorts|streams)\/?$/);
    return m ? m[1] : null;
  }

  // La page YouTube garde en mémoire les chaînes déjà visitées (éléments
  // ytd-browse cachés) : on ne lit que celle qui est affichée.
  function pageVisible() {
    return [...document.querySelectorAll('ytd-browse[page-subtype="channels"]')]
      .find((b) => !b.hidden && b.offsetParent !== null) || null;
  }

  function idChaine(page) {
    const id = page?.data?.metadata?.channelMetadataRenderer?.externalId;
    if (id && id.startsWith('UC')) return id;
    const m = location.pathname.match(/^\/channel\/(UC[\w-]{22})/);
    return m ? m[1] : null;
  }

  function bouton(href) {
    const a = document.createElement('a');
    a.id = ID;
    a.href = href;
    a.textContent = '▶ Tout lire';
    a.title = 'Lire toutes les vidéos de cet onglet, de la plus récente à la plus ancienne';
    a.style.cssText = [
      'display:inline-flex', 'align-items:center', 'height:32px', 'padding:0 14px',
      'margin:0 0 0 12px', 'align-self:center', 'border-radius:8px', 'flex:none',
      'background:var(--yt-spec-text-primary,#0f0f0f)',
      'color:var(--yt-spec-base-background,#fff)',
      'font:500 14px/1 Roboto,Arial,sans-serif', 'text-decoration:none', 'white-space:nowrap',
    ].join(';');
    return a;
  }

  function maj() {
    const tab = onglet();
    const page = tab && pageVisible();
    const id = page && idChaine(page);
    const ancien = document.getElementById(ID);
    if (!id) { ancien?.remove(); return; }

    const href = `/playlist?list=${PREFIXES[tab]}${id.slice(2)}&playnext=1`;
    // La barre « Les plus récentes / Populaires / Les plus anciennes » : le
    // bouton s'y ajoute en dernier, à la suite des pastilles de tri.
    const barre = page.querySelector('ytd-rich-grid-renderer chip-bar-view-model [role="tablist"]');
    if (!barre) return;
    if (ancien && ancien.parentElement === barre && ancien.getAttribute('href') === href) return;
    ancien?.remove();
    barre.appendChild(bouton(href));
  }

  let attente = 0;
  function bientot() {
    if (attente) return;
    attente = setTimeout(() => { attente = 0; maj(); }, 300);
  }

  document.addEventListener('yt-navigate-finish', bientot);
  new MutationObserver(bientot).observe(document.documentElement, { childList: true, subtree: true });
  maj();
})();
