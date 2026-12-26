// ==UserScript==
// @name        X : la touche S n'ouvre plus le menu Partager
// @namespace   Violentmonkey Scripts
// @version     1.1.0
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
// @description Trois touches de Speeder font autre chose sur X : S (ralentir) ouvre le menu Partager, X (avancer) bloque l'auteur du post, R (vitesse normale) ouvre une réponse. Le script les cache à X : Speeder les reçoit toujours.
// ==/UserScript==
// Mise à jour : installer depuis le lien @downloadURL ci-dessus (pas depuis un
// fichier local, que Violentmonkey ne relit jamais). Il revérifie ce lien chaque
// jour ; pour forcer : tableau de bord → « Vérifier les mises à jour ». Une
// version n'est prise que si @version augmente. Recharger ensuite les onglets
// déjà ouverts : ils gardent l'ancienne version.
// Le nom ne parle que de S (v1.0.0) : le changer en ferait un autre script pour
// Violentmonkey, à réinstaller à la main.

(() => {
  'use strict';

  // Touches de Speeder que X prend aussi, avec ce que X en fait :
  const TOUCHES = new Set([
    's', // menu Partager du post
    'x', // bloquer ou débloquer l'auteur
    'r', // répondre
  ]);

  // Dans un champ de saisie, ces touches restent des lettres comme les autres.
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
    if (!e.key || !TOUCHES.has(e.key.toLowerCase())) return;
    if (e.ctrlKey || e.metaKey || e.altKey || dansUnChamp(e)) return;
    e.stopImmediatePropagation();
  }, true);
})();
