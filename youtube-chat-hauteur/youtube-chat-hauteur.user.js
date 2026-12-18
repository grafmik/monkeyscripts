// ==UserScript==
// @name        YouTube : chat à la hauteur de la fenêtre
// @namespace   Violentmonkey Scripts
// @version     1.0.0
// @description Le panneau du chat (direct ou replay) ne dépasse plus le bas de la fenêtre : YouTube lui impose 596 px minimum, ce qui cache le bas (où arrivent les messages) quand la page est basse ou zoomée.
// @author      Mik
// @match       https://www.youtube.com/*
// @grant       none
// @run-at      document-start
// @noframes
// @downloadURL https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/youtube-chat-hauteur/youtube-chat-hauteur.user.js
// @updateURL   https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/youtube-chat-hauteur/youtube-chat-hauteur.user.js
// ==/UserScript==
// Mise à jour : installer depuis le lien @downloadURL ci-dessus (pas depuis un
// fichier local, que Violentmonkey ne relit jamais). Une version n'est prise
// que si @version augmente. Recharger ensuite les onglets déjà ouverts.

(function () {
  'use strict';

  // On ne touche à rien quand le panneau tient : on plafonne seulement sa
  // hauteur (et le minimum de 596 px) à la place dispo = fenêtre − en-tête
  // YouTube (--ytd-masthead-height, 56 px) − marges haute et basse.
  const css = `
    ytd-watch-flexy:not([theater]):not([fullscreen]) ytd-live-chat-frame#chat:not([collapsed]) {
      min-height: min(596px, calc(100vh - var(--ytd-masthead-height, 56px) - 36px)) !important;
      max-height: calc(100vh - var(--ytd-masthead-height, 56px) - 36px) !important;
    }
  `;

  function inject() {
    if (document.getElementById('yt-chat-hauteur')) return;
    const style = document.createElement('style');
    style.id = 'yt-chat-hauteur';
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  inject();
  document.addEventListener('DOMContentLoaded', inject);
})();
