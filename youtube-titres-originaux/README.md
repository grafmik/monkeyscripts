# YouTube : titres anglais en version originale

Quand le compte ou le navigateur est en français, YouTube traduit
automatiquement le titre des vidéos en français. Une chaîne anglophone se
retrouve avec « Elon a mis l'industrie entière de l'IA en échec et mat » au lieu
de « Elon Has Checkmated The Entire AI Industry ».

Le script remet le titre original **quand il est en anglais**. Pour une autre
langue (espagnol, allemand, japonais…), la traduction française reste.

## Installation

Violentmonkey → ouvrir
[le script](https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/youtube-titres-originaux/youtube-titres-originaux.user.js)
et cliquer sur « Installer ». Actif sur `www.youtube.com`.

## Où

Grilles (accueil, chaînes, suggestions), résultats de recherche, Shorts, et
page de la vidéo : titre, onglet du navigateur, panneau de description, titre
en plein écran. L'infobulle au survol suit.

Non traités : les descriptions et le doublage audio automatique.

## Comment ça marche

La page ne contient que la traduction : ni le titre original, ni la langue de
la vidéo. Le service oEmbed de YouTube
(`youtube.com/oembed?url=…watch?v=<id>`), lui, rend toujours le titre original.
Le script le demande une fois par vidéo affichée (6 demandes à la fois au
plus), puis remplace le texte si ce titre est en anglais.

Pour juger la langue, il compte les petits mots courants de l'anglais (the,
you, why…) et ceux du français, de l'espagnol, de l'allemand, de l'italien, du
portugais et du néerlandais, ainsi que les mots accentués. Un alphabet non
latin (cyrillique, japonais…) n'est jamais compté comme de l'anglais. Un titre
sans aucun indice (« Tesla Q4 2026 ») est compté comme anglais.

YouTube réécrit ses titres en naviguant et réutilise ses vignettes : le script
repasse sur la page dès qu'elle change, au plus deux fois par seconde. Le titre
traduit peut donc rester visible un court instant.

Les playlists ont aussi un lien `/watch?v=…` : le script ne touche une vignette
que si elle désigne bien cette vidéo, pour ne pas remplacer le nom d'une
playlist par le titre de sa première vidéo.

## Vérifié

Le 2026-12-21, dans le navigateur intégré de Claude, avec YouTube passé en
français (cookie `PREF=hl=fr`), script collé dans la page :
- chaîne `@SolvingTheMoneyProblem/videos` : 30 titres sur 30 de nouveau en anglais,
  infobulles comprises ;
- page d'une vidéo ouverte depuis la chaîne : titre, onglet et panneau de
  description en anglais ;
- recherche « tesla robotaxi review » : YouTube avait reçu « J'ai essayé le
  Cybercab de Tesla… », la page affiche « I Rode in Tesla's Cybercab… » ;
- détection de la langue : 20 titres d'essai sur 20 bien classés.

Non vérifié : un titre non anglais traduit par YouTube qui garde bien sa
traduction (dans la recherche en espagnol, YouTube n'avait rien traduit). Le
script n'a pas non plus été installé dans Violentmonkey pour ce test.
