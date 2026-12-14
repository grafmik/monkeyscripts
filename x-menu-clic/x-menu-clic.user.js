// ==UserScript==
// @name        X : menu de gauche cliquable sur les boutons seulement
// @namespace   Violentmonkey Scripts
// @version     1.0.0
// @downloadURL https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/x-menu-clic/x-menu-clic.user.js
// @updateURL   https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/x-menu-clic/x-menu-clic.user.js
//
// @match       https://x.com/*
// @match       https://twitter.com/*
// @match       https://mobile.x.com/*
// @run-at      document-start
// @noframes
// @grant       none
//
// @author      Mik
// @description Dans le menu de gauche de X (Accueil, Explorer, Notifications…), seul le bouton visible réagit au survol et au clic : plus la bande vide à sa droite, large de 200 px avec Minimal Theme for Twitter.
// ==/UserScript==
// Mise à jour : installer depuis le lien @downloadURL ci-dessus (pas depuis un
// fichier local, que Violentmonkey ne relit jamais). Il revérifie ce lien chaque
// jour ; pour forcer : tableau de bord → « Vérifier les mises à jour ». Une
// version n'est prise que si @version augmente. Recharger ensuite les onglets
// déjà ouverts : ils gardent l'ancienne version.

(() => {
  'use strict';

  // Chaque entrée du menu est un lien <a> large comme toute la colonne (260 px),
  // alors que la partie visible, la « pilule » arrondie qui s'allume au survol,
  // est son premier enfant, calé à gauche : 50 px avec Minimal Theme for Twitter
  // (icône seule), ~150 px sans. Le reste du lien est invisible mais cliquable.
  // Remède : le lien ne capte plus la souris, sa pilule si. Le survol (:hover et
  // évènements souris) et le clic remontent quand même de la pilule jusqu'au
  // lien : il marche comme avant, mais seulement sur ce qu'on voit.
  // Le bouton du compte, en bas, a le même défaut avec Minimal (seul l'avatar se
  // voit, le bouton fait toute la largeur) : ses enfants gardent la souris. Son
  // menu s'ouvre sur un clic capté par le <div> qui l'enveloppe (aussi large) :
  // celui-là non plus ne doit pas capter la souris.
  const CSS = `
    header[role="banner"] nav[role="navigation"] > :is(a, button),
    header[role="banner"] [data-testid="SideNav_AccountSwitcher_Button"],
    header[role="banner"] div:has(> [data-testid="SideNav_AccountSwitcher_Button"]) {
      pointer-events: none !important;
    }
    header[role="banner"] nav[role="navigation"] > :is(a, button) > *,
    header[role="banner"] [data-testid="SideNav_AccountSwitcher_Button"] > * {
      pointer-events: auto !important;
    }`;

  const style = document.createElement('style');
  style.id = 'x-menu-clic';
  style.textContent = CSS;
  // À document-start, <head> n'existe pas encore : documentElement suffit.
  (document.head || document.documentElement).appendChild(style);
})();
