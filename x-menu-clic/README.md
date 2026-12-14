# X : menu de gauche cliquable sur les boutons seulement

Dans le menu de gauche de X (Accueil, Explorer, Notifications, Plus…), chaque
bouton est en réalité un lien aussi large que toute la colonne : on pouvait
cliquer, et allumer le bouton au survol, bien à droite de ce qu'on voit. Avec
[Minimal Theme for Twitter](https://addons.mozilla.org/firefox/addon/minimaltwitter/),
qui réduit le menu aux icônes, cette bande invisible faisait **200 px** à
droite de chaque icône de 50 px.

Avec le script, seul le bouton visible (la pastille arrondie) réagit à la
souris. Même chose pour le bouton du compte, en bas.

## Installation

Violentmonkey → ouvrir
[le script](https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/x-menu-clic/x-menu-clic.user.js)
et cliquer sur « Installer ». Actif sur `x.com`, `twitter.com` et
`mobile.x.com`.

## Comment ça marche

Une simple feuille de style. Chaque entrée du menu est un `<a>` large comme la
colonne, dont le premier enfant est la pastille visible, calée à gauche. Le
lien passe en `pointer-events: none`, la pastille en `auto` : la souris ne
« touche » plus que la pastille, mais le survol et le clic remontent d'elle
jusqu'au lien, qui marche donc comme avant.

Le bouton du compte est enveloppé d'un `<div>` aussi large qui ouvre lui-même
le menu du compte au clic : il passe aussi en `pointer-events: none`.

## Vérifié

Le 2026-12-15, dans Firefox, connecté, avec Minimal Theme for Twitter 6.6.0,
fenêtre de 1920 px (vrais clics souris) :
- clic sur l'icône Explorer : ouvre Explorer ; clic 200 px à sa droite : rien ;
- clic sur l'icône Plus : ouvre le menu ; à sa droite : rien ;
- clic sur l'avatar du compte : ouvre le menu du compte ; à sa droite : rien ;
- clics dans le vide à droite d'Accueil et de Notifications : rien.

Sans Minimal, la structure du menu est la même (mesurée : pastilles de
130 à 200 px dans des liens de 260 px), mais le script n'y a pas été rejoué.
