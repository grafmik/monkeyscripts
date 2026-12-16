# TikTok : vidéo entière en petite fenêtre

Dans la mise en page de TikTok où les boutons (j'aime, commentaires…) sont à
droite de la vidéo, TikTok refuse de rétrécir la vidéo sous environ
**348 × 619 px**. Si la fenêtre fait moins d'environ 650 px de haut (fenêtre
basse, ou page zoomée vers 150 %), le bas de la vidéo sort de l'écran : la
légende et la barre de progression sont coupées.

Avec le script, la vidéo garde son format et rétrécit jusqu'à tenir dans la
fenêtre.

## Installation

Violentmonkey → ouvrir
[le script](https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/tiktok-video-entiere/tiktok-video-entiere.user.js)
et cliquer sur « Installer ». Actif sur `www.tiktok.com`.

## Comment ça marche

Une feuille de style d'une ligne. La carte vidéo de TikTok
(`SectionMediaCardContainer`) a un format 9/16 et une hauteur maximale égale à
celle de la fenêtre moins les marges, mais aussi
`min-width: calc(500px - 9.5rem)` et `min-height: calc(888.889px - 16.8889rem)`.
Quand la fenêtre est trop basse, ce minimum l'emporte sur le maximum. Le script
remet les deux minimums à zéro.

La feuille est posée dès le début du chargement, quand la page n'a parfois pas
encore d'élément racine, puis reposée si la page la retire.

Le défaut ne vient pas de Speeder / MikSpeeder : il se produit sans aucune
extension.

## Vérifié

Le 2026-12-17, dans Firefox, sans compte, sur
`https://www.tiktok.com/@teachingtts/video/7719417756717698335`, zone
d'affichage de 860 × 617 px :
- sans le script : carte de 348 × 618 px, du haut à 634 px, donc coupée de
  17 px en bas (légende tronquée) ;
- avec le script, injecté au début du chargement : carte de 329 × 584 px, de
  16 à 600 px, entière, barre de progression comprise ;
- dans l'autre mise en page de TikTok (barre de lecture dans la vidéo), rien
  ne change : elle tenait déjà dans la fenêtre.
