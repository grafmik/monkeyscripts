# X : télécharger les vidéos

Un bouton **télécharger** en haut à droite de chaque vidéo (et de chaque GIF)
des posts X. Un clic enregistre le MP4 complet, son compris, dans la
**meilleure qualité** que X propose (jusqu'à la 4K), sous le nom
`compte_numéro-du-post.mp4` (`_1`, `_2`… quand un post a plusieurs vidéos).

## Installation

Violentmonkey → ouvrir
[le script](https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/x-video-download/x-video-download.user.js)
et cliquer sur « Installer ». Actif sur `x.com` et `twitter.com`, fil, profils,
pages de post et posts cités.

Violentmonkey demande l'autorisation d'accéder à `cdn.syndication.twimg.com` et
`video.twimg.com` : c'est normal, voir plus bas.

## Le bouton

| Aspect | Signification |
| --- | --- |
| flèche sur fond sombre | prêt ; bleu au survol |
| `…` puis `37 %` | téléchargement en cours |
| vert | fichier enregistré (nom et taille dans l'infobulle) |
| rouge `!` | échec, raison dans l'infobulle ; cliquer pour réessayer |

Le clic sur le bouton n'ouvre pas le post et ne met pas la vidéo en pause.

## Comment ça marche

La vidéo que X affiche arrive en petits morceaux (HLS, adresse `blob:`) :
inutilisable telle quelle. Mais X publie, pour chaque post, la liste de ses
MP4 complets dans toutes les qualités : c'est le service des tweets intégrés,
`cdn.syndication.twimg.com/tweet-result?id=<numéro>`, public, le même que l'on
soit connecté ou non. Le script :

1. trouve le numéro du post (lien permanent de l'`<article>`, celui qui porte
   l'heure) ;
2. lit la fiche du post sur ce service (une fois par post), post cité compris ;
3. relie la `<video>` cliquée à son média grâce à son image d'attente
   (`poster`), qui porte la même clé que la vignette du média ;
4. télécharge le MP4 au plus haut débit depuis `video.twimg.com` et
   l'enregistre.

x.com n'a pas le droit de lire ce service (CORS, CSP) : le script passe donc
par `GM_xmlhttpRequest` de Violentmonkey, d'où les deux `@connect`.

## Limites

- La 4K pèse lourd (69 Mo pour la vidéo 4K de l'essai) : le fichier est chargé en
  mémoire avant d'être enregistré.
- Un post protégé, supprimé ou réservé aux adultes peut être absent du service
  public : le bouton passe au rouge.

## Vérifié

Le 2026-12-12, sur le vrai x.com (non connecté, Chrome piloté en CDP, appels
de Violentmonkey simulés) : bouton posé sur les 2 vidéos d'une page de post,
vidéo 4K du post (69 Mo) et vidéo d'une réponse (1080×1920, 25 Mo, H.264 + AAC,
36 s) enregistrées sous le bon nom, GIF (800×800) aussi. Pas encore essayé
connecté, ni dans Firefox.
