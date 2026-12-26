// ==UserScript==
// @name        X : la touche S n'ouvre plus le menu Partager
// @namespace   Violentmonkey Scripts
// @version     1.0.0
// @downloadURL https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/x-sans-raccourci-s/x-sans-raccourci-s.user.js
// @updateURL   https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/x-sans-raccourci-s/x-sans-raccourci-s.user.js
//
// @match       https://x.com/*
// @match       https://twitter.com/*
// @match       https://mobile.x.com/*
// @run-at      document-start
// @noframes
// @grant       none
//
// @author      Mik
// @description Sur X, S ouvre le menu Partager du post (Envoyer via X Chat, Copier le lien, Poster la vidéo) alors que c'est la touche « ralentir » de Speeder. Le script cache cette touche à X : Speeder la reçoit toujours.
// ==/UserScript==
// Mise à jour : installer depuis le lien @downloadURL ci-dessus (pas depuis un
// fichier local, que Violentmonkey ne relit jamais). Il revérifie ce lien chaque
// jour ; pour forcer : tableau de bord → « Vérifier les mises à jour ». Une
// version n'est prise que si @version augmente. Recharger ensuite les onglets
// déjà ouverts : ils gardent l'ancienne version.

(() => {
  'use strict';

  // Dans un champ de saisie, S doit rester une lettre comme une autre.
  function dansUnChamp(e) {
    const el = e.composedPath()[0];
    return el instanceof Element &&
      (el.isContentEditable || el.closest('input, textarea, select, [role="textbox"]') !== null);
  }

  // Une touche descend de window vers la page, puis remonte. Speeder l'écoute
  // sur window, à la descente ; X l'écoute sur document. On l'arrête donc sur
  // document, à la descente : après Speeder, avant X. Surtout pas sur window :
  // selon l'ordre de chargement, Speeder ne la recevrait plus.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 's' && e.key !== 'S') return;
    if (e.ctrlKey || e.metaKey || e.altKey || dansUnChamp(e)) return;
    e.stopImmediatePropagation();
  }, true);
})();
