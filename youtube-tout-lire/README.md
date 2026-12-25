# YouTube : bouton « Tout lire » sur une chaîne

Ajoute un bouton **▶ Tout lire** à côté des boutons de tri (Les plus récentes,
Populaires, Les plus anciennes) sur les onglets **Vidéos**, **Shorts** et
**En direct** d'une chaîne, par exemple `youtube.com/@MBizarro/videos`.

Un clic lance toutes les vidéos de l'onglet à la suite, de la plus récente à la
plus ancienne, avec la liste de lecture sur le côté.

## Installation

Violentmonkey → ouvrir
[le script](https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/youtube-tout-lire/youtube-tout-lire.user.js)
et cliquer sur « Installer ». Actif sur `www.youtube.com`.

## Comment ça marche

YouTube tient pour chaque chaîne (identifiant `UC…`) des listes de lecture
automatiques de ses mises en ligne, qu'il ne montre pas :
`UULF…` pour l'onglet Vidéos, `UUSH…` pour les Shorts, `UULV…` pour les
directs. Le bouton ouvre la bonne liste avec `playnext=1`, qui démarre aussitôt
la première vidéo.

L'ordre est toujours celui des mises en ligne, de la plus récente à la plus
ancienne, même si le tri « Populaires » est choisi.

L'identifiant de la chaîne est lu dans les données de la page affichée.
YouTube garde en mémoire les chaînes déjà visitées : le script ne lit que celle
qu'on voit, et suit la navigation d'un onglet ou d'une chaîne à l'autre.

## Vérifié

Le 2026-12-26, dans un Chromium de test, script injecté dans la page :
- `@MBizarro/videos` : bouton à droite de « Oldest » ; le clic ouvre la
  première vidéo, liste « Videos » 1 / 2 697 (le compteur de l'onglet) ;
- passage aux onglets Shorts (liste `UUSH…`), Playlists (pas de bouton), puis
  retour ;
- passage à une autre chaîne sans recharger : le bouton prend le nouvel
  identifiant.

Non vérifié : l'installation dans Violentmonkey et l'onglet En direct (la
chaîne d'essai n'en a pas).
