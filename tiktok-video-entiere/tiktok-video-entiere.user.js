// ==UserScript==
// @name        TikTok : vidéo entière en petite fenêtre
// @namespace   Violentmonkey Scripts
// @version     1.0.0
// @downloadURL https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/tiktok-video-entiere/tiktok-video-entiere.user.js
// @updateURL   https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/tiktok-video-entiere/tiktok-video-entiere.user.js
//
// @match       https://www.tiktok.com/*
// @run-at      document-start
// @noframes
// @grant       none
//
// @author      Mik
// @description Dans une fenêtre basse ou zoomée, TikTok refuse de rétrécir sa vidéo sous ~348 × 619 px et en coupe le bas (légende, barre de progression). Le script lève ce minimum : la vidéo rétrécit et reste entière.
// ==/UserScript==
// Mise à jour : installer depuis le lien @downloadURL ci-dessus (pas depuis un
// fichier local, que Violentmonkey ne relit jamais). Il revérifie ce lien chaque
// jour ; pour forcer : tableau de bord → « Vérifier les mises à jour ». Une
// version n'est prise que si @version augmente. Recharger ensuite les onglets
// déjà ouverts : ils gardent l'ancienne version.

(() => {
  'use strict';

  // Carte vidéo de la mise en page TikTok « boutons à droite de la vidéo »
  // (vue en décembre 2026) : aspect-ratio 9/16 et max-height = hauteur de la
  // fenêtre moins les marges, mais aussi min-width: calc(500px - 9.5rem) et
  // min-height: calc(888.889px - 16.8889rem), soit ~348 × 619 px. Sous ~651 px
  // de haut (fenêtre basse, ou zoom ~150 %), le minimum l'emporte sur le
  // maximum et le bas de la carte sort de la fenêtre. Sans minimum, la carte
  // garde son format et rétrécit jusqu'à tenir.
  const ID = 'tiktok-video-entiere';
  const CSS =
    '[class*="SectionMediaCardContainer"]{min-width:0!important;min-height:0!important}';

  const install = () => {
    if (document.getElementById(ID)) return;
    const parent = document.head || document.documentElement;
    if (!parent) return;
    const style = document.createElement('style');
    style.id = ID;
    style.textContent = CSS;
    parent.appendChild(style);
  };

  // Au tout début du chargement, la page n'a parfois pas encore d'élément
  // racine, et la page peut ensuite retirer ce qu'elle n'a pas rendu
  // elle-même : on (re)pose la feuille dès qu'elle manque.
  install();
  new MutationObserver(install).observe(document, { childList: true, subtree: true });
})();
