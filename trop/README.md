# TROP : pause forcée à la Gaspar Noé

X est fait pour qu'on y reste. Ce script impose un temps d'arrêt **quand on y a
passé trop de temps** (14 minutes cumulées, défiler les consomme deux fois plus
vite, et seules 2 h 15 d'affilée loin de X les rendent), en même temps sur tous les onglets X : la
page est **bloquée 2 h 15** et le mot **TROP** envahit l'écran, en blanc sur
noir, sur toute la largeur. Il bat comme un cœur qui s'emballe pendant vingt-sept
minutes, puis chaque lettre se fissure lentement, vingt-sept minutes chacune, avant
de tomber en éclats, et la page réapparaît avec ses 14 minutes rendues.

Il pose aussi un **bouton de téléchargement** sur chaque vidéo des posts X
(MP4 en meilleure qualité, rangé dans `Téléchargements/x.com`), avec une
limite : **8 vidéos par jauge de 14 minutes**. Voir [Télécharger les vidéos](#télécharger-les-vidéos).

## Installation

Violentmonkey / Tampermonkey → nouveau script → coller `trop.user.js`, ou
ouvrir directement
[le script brut](https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/trop/trop.user.js).
Actif sur `x.com`, `twitter.com` et `mobile.x.com`.

L'ancien script séparé « X : télécharger les vidéos » est fondu ici depuis la
v5.0 : le **supprimer** de Violentmonkey, sinon chaque vidéo aurait deux
boutons.

Pour que les vidéos aillent dans le dossier `Téléchargements/x.com` (v5.2),
cocher une fois dans Violentmonkey : tableau de bord → **Réglages** → **Use
browser download API**, puis accepter l'autorisation que demande le navigateur
(« Télécharger des fichiers… »). Sans cette case, les vidéos arrivent à la
racine des téléchargements, sous le nom `x.com_compte_numéro.mp4`.

## Déroulé (2 h 15)

`DUREE_TOTALE = ATTENTE_MIN × 60 = 8 100 s`, en cinq parts égales : ~27 min de
battements, puis **27 min par lettre** (`ECART_FISSURE = 1 620 s`), puis le fondu.

| Temps | Ce qui se passe |
| --- | --- |
| 0 → 0,9 s | Les lettres surgissent du fond l'une après l'autre, avec un léger rebond |
| 0,9 → ~1619 s | Le mot bat comme un cœur (« poum-pa »), de 58 à 104 battements/min, sur ~27 min. Il tremble à 24 images/s comme une caméra à l'épaule, avance lentement vers le spectateur, et un contour fantôme flou jaillit à chaque battement |
| 1619 s | Le T reçoit le choc : les premières fissures noires partent du point d'impact |
| 1619 → 3234 s | Le T se fissure lentement, en ~80 étapes : chaque fissure (tronçon de rayon, puis arc d'anneau) s'ouvre à moitié puis se prolonge plus tard ; rares au début, de plus en plus serrées ; chacune secoue la lettre, qui se disjoint peu à peu. Dès la première fissure, le mot ne tremble plus : seules les fissures secouent leur lettre, d'un coup sec |
| 3234 → 3236 s | Les éclats du T tombent en tournoyant en 3D |
| 3236 → 3239 s | Pause : « ROP » reste seul, immobile |
| 3239 s, 4859 s, 6479 s | Même chose pour R, puis O, puis P : 27 min chacune |
| 8096 → 8100 s | Le noir s'efface, la page apparaît en fondu |
| 8100 s | Clavier, souris et défilement sont rendus, la jauge revient à zéro |

**Léger** : l'animation ne se redessine qu'à 24 images/s (le rythme du tremblement), et seuls les styles qui changent sont réécrits ; les éclats tombés sont cachés. Mesuré dans Chrome (v4.13, temps du fil principal) : ~3 % du début à la fin de la séquence, contre 8 à 20 % avant (la charge montait de lettre en lettre).

**Mêmes fissures partout** : le motif de chaque lettre (point d'impact,
fissures, ordre d'apparition, trajectoires des éclats) est tiré d'un hasard
reproductible dont la graine est l'heure de début de la séquence, commune à
tous les onglets, et le rang de la lettre. Deux onglets, ou un onglet rechargé,
montrent exactement les mêmes fissures au même moment, mises à l'échelle de
l'écran. Seul le tremblement reste tiré au hasard par chaque onglet.

Tout se règle dans les constantes en tête de script (`MOT`, `DUREE_TOTALE`,
`ATTENTE_MIN`, `PAUSE_LETTRES`, `DUREE_CHUTE`, `BPM_DEBUT`…) ; les durées par
lettre, `T_FISSURE`, la fin et le fondu se recalculent tout seuls à partir de
la durée totale.

## La fonte

Gaspar Noé utilise la **Futura Extra Bold Condensed** : affiches de *Seul
contre tous*, génériques d'*Enter the Void* et de *Climax*.
Le script la prend dans les polices installées : **macOS la fournit
d'origine** (Futura Condensed ExtraBold). Sur une machine qui n'a pas de
Futura, il se rabat sur Impact.

La police n'est pas téléchargée : x.com interdit les polices externes (CSP
`font-src`), alors qu'une police locale (`local()`) ne passe pas par le réseau.

## Ce qui est bloqué pendant la séquence

- clavier (y compris les raccourcis de X et du navigateur que la page peut
  intercepter : espace, flèches, F5…), souris, molette, tactile, clic droit,
  sélection ;
- le défilement de la page ;
- le focus : le `<body>` est rendu `inert`, rien ne peut recevoir de saisie ;
- les vidéos : celle en cours de lecture est stoppée dès le déclenchement, et
  celles que X relance toutes seules sont remises en pause.

Restent hors de portée d'une page web, par conception du navigateur : ⌘W,
⌘T, ⌘L, ⌘Q, la barre d'onglets. Fermer l'onglet reste donc possible, et c'est
très bien comme ça.

**Sauf sur un article ou un post en lecture** (v5.4) : ceux-là restent
lisibles pendant le TROP. L'onglet qui en affiche un lève le voile : plus de
scène, page utilisable (défilement, clics, vidéos), et le panneau dit
**« Rendu dans 54:01 »** avec le voyant **ARTICLE** ou **LECTURE**. Dès que
l'onglet affiche autre chose (le fil, un autre post), la séquence revient
dans la seconde, là où elle en est. Pour y arriver pendant le TROP, la page
étant bloquée : bouton Précédent du navigateur, adresse tapée (⌘L), lien
ouvert depuis une autre appli, ou onglet déjà ouvert dessus. Sur la page d'un
post, un article n'est reconnu qu'une fois son contenu chargé : la scène
s'affiche une seconde ou deux avant de se retirer. Mettre un post en lecture
reste impossible pendant le TROP (le bouton n'est montré qu'en dehors).

## Quand ça se déclenche

Pas à l'arrivée : seulement quand on a **trop** utilisé X récemment. C'est une
**jauge de 14 minutes** qui se remplit quand on regarde, et **ne se vide pas
peu à peu quand on part** :

- chaque seconde passée **à regarder** X (onglet au premier plan **et** fenêtre
  active) la remplit d'**une** seconde ;
- chaque seconde passée **à défiler** la remplit de **deux** : défiler fait monter
  la jauge deux fois plus vite. En défilant sans arrêt, elle se remplit en
  ~7 min ;
- **quitter X** arrête de la remplir, mais ne rend rien seconde par seconde : il
  lance un **décompte de 2 h 15** (voir plus bas). « Quitter X », c'est changer d'onglet, réduire la fenêtre,
  **changer de bureau (Space)** ou passer sur une autre appli : tout ce qui fait
  que la fenêtre n'est plus au premier plan (`visibilityState` *et*
  `document.hasFocus()`).

**Lire un article X ne compte pas.** Les articles (format long, parfois 30 min
de lecture) obligent à défiler sans arrêt : au tarif du fil, la jauge serait
pleine au premier tiers. Pendant qu'un article est à l'écran, la jauge est
**figée** : elle ne se remplit pas, et le décompte d'absence ne court pas non
plus (on est sur X). Le voyant du panneau passe au vert : **ARTICLE**.
Reconnaissance (relevée sur x.com le 2026-11-14) : l'adresse
`/<compte>/article/<id>` (vue plein écran), ou, sur la page du tweet
`/<compte>/status/<id>`, des liens vers `/<compte>/article/<même id>`. Un tweet
qui cite un article, ou un article aperçu dans le fil, ne fige rien.

**Un post peut aussi être lu sans compter** (v5.3). Sur la page d'un post
(`/<compte>/status/<id>`, hors fil d'accueil), le panneau montre un bouton
**⏸ Lire ce post sans compter**. Un clic met le post **en lecture** : la jauge
est figée comme pour un article, tant que la page de ce post est affichée, et
le voyant passe au bleu : **LECTURE**. Le bouton devient **▶ Recompter ce
post** pour annuler. Le choix est retenu et partagé entre onglets (clé
`trop:lectures`, les 200 derniers posts) : revenir plus tard sur ce post fige
encore la jauge. Ouvrir un autre post depuis celui-ci, ou revenir au fil,
compte de nouveau. Le bouton n'apparaît ni sur un article (déjà figé), ni
pendant le TROP.

Articles et posts en lecture restent aussi **lisibles pendant le TROP** : voir
[Ce qui est bloqué pendant la séquence](#ce-qui-est-bloqué-pendant-la-séquence).

Les 14 minutes reviennent d'un coup, et seulement après **2 h 15**
(`ATTENTE_MIN`) d'attente, de l'une de ces deux façons :

- **en partant de X** : dès qu'aucun onglet X n'est plus au premier plan, le
  décompte démarre. 2 h 15 d'affilée loin de X → jauge à zéro, même sans
  être allé jusqu'à TROP. Revenir sur X avant la fin **annule** le décompte : la
  jauge reprend là où elle était, et le prochain départ repart de 135:00. Le
  décompte court aussi quand aucun onglet X n'est ouvert, ou quand la machine
  est en veille : la remise à zéro se fait à la réouverture ;
- **par TROP** : jauge pleine → TROP, pendant 2 h 15 : c'est l'attente. À
  la fin de la séquence, la jauge revient à zéro (clé `trop:recup`). Fermer
  l'onglet n'y change rien : un onglet X rouvert pendant ces 2 h 15 rejoint
  la séquence là où elle en est.

Le solde avance seconde par seconde (lissé, sans à-coups). Un défilement, c'est
molette, tactile, ou un défilement juste après une touche (espace, j/k, flèches)
ou un clic (ascenseur) ; les repositionnements faits par X lui-même ne comptent
pas, et les secondes de la séquence TROP ne comptent ni dans un sens ni dans
l'autre (solde gelé).

Réglages : `BUDGET_MIN`, `COUT_DEFILEMENT`, `ATTENTE_MIN`.

### Partage entre onglets

Le solde et l'heure de la dernière séquence sont partagés entre les onglets du
site (`localStorage`, clés `trop:base`, `trop:surcout`, `trop:maj`, `trop:vu`,
`trop:defileVu`, `trop:debut` et `trop:recup`) :

- une **seule horloge** (`trop:maj`) fait avancer le solde : le premier onglet
  qui s'éveille consomme le temps écoulé puis repousse l'horloge, les autres
  voient alors un delta nul. Le temps n'est donc compté qu'une fois, quel que
  soit le nombre d'onglets. Seul compte le temps où un onglet était déjà au
  premier plan à la seconde précédente : en rouvrant X après une absence, le
  temps passé sans onglet ouvert n'est pas compté ;
- quand la jauge est pleine, l'onglet affiché lance la séquence, note l'heure
  de récupération (sa fin), et tous les autres onglets X démarrent au même
  instant, sur la même horloge : changer d'onglet n'y échappe pas ;
- un onglet ouvert pendant une séquence la rejoint là où elle en est.

## Le panneau en haut à droite

```
TROP dans 3:25                  [×2]
▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬────────────
10:35 / 14:00       −5:20 en défilant
⬇ 3 / 8 vidéos
```

Mis à jour chaque seconde, dans tous les onglets :

- **le titre** : le temps restant si l'on continue à regarder sans défiler.
  Il descend d'une seconde par seconde, et passe **au rouge dans la dernière
  minute** ;
- **le voyant ×2** s'allume en rouge tant qu'on défile : le compte à rebours
  perd alors 2 s par seconde. Il devient **ARTICLE** (vert) pendant la lecture
  d'un article, **LECTURE** (bleu) sur un post mis en lecture : jauge figée ;
- **la barre** se remplit du temps passé à regarder (blanc) et de ce que le
  défilement a coûté en plus (rouge) ;
- dessous : le budget consommé, et ce qui a été perdu à défiler ;
- la ligne **⬇ vidéos**, dès la première vidéo téléchargée : combien sur 8,
  en rouge à 8 / 8. Elle disparaît pendant le TROP. La progression d'un
  téléchargement se lit sur le bouton de la vidéo, pas dans le panneau ;
- sur la page d'un post, le bouton **⏸ Lire ce post sans compter** (voir
  [Quand ça se déclenche](#quand-ça-se-déclenche)).

Quitter X fige le compte. Si la fenêtre reste visible sans avoir le focus
(autre appli à côté, second écran), le titre devient **« Rendu dans 119:59 »** :
le décompte avant que la jauge soit rendue.

Le panneau laisse passer les clics (`pointer-events: none`), sauf sur son
bouton « lecture », qui ne prend pas le focus (l'espace continue de faire
défiler X sans le rebasculer). Il vit dans un shadow
root fermé comme la scène, et reste **toujours affiché**, même pendant la
séquence : il est placé dans le top layer (popover) et y repasse au-dessus de
la scène au début de chaque TROP. Il montre alors **« Rendu dans 54:01 »**,
le temps avant que la page soit rendue, et la barre se vide à mesure que
l'attente passe (« jauge rendue à la fin »). Le voyant n'y reparaît que sur
un article (**ARTICLE**) ou un post en lecture (**LECTURE**), que le TROP
laisse lire. Le panneau s'élargit au besoin pour que le titre et le voyant
tiennent côte à côte.

## Compatibilité avec Minimal Twitter

L'extension [Minimal Theme for Twitter](https://chromewebstore.google.com/detail/minimal-theme-for-twitter/pobhoodpcipjmedfenaigbeloiidbflp)
restyle la page de X avec sa propre CSS. Le script ne peut pas entrer en conflit
avec elle :

- la scène est un élément à part, enfant de `<html>` et hors du `<body>` que
  gèrent X et l'extension ;
- son contenu vit dans un **shadow root fermé** : aucune CSS extérieure (ni
  celle de X, ni celle de Minimal Twitter) ne l'atteint ;
- elle est placée dans le **top layer** du navigateur (API popover) : elle passe
  au-dessus de tout, quel que soit le `z-index` des autres éléments ;
- la séquence ne lit ni ne modifie le DOM de X ; seuls les boutons de
  téléchargement s'y posent, sur les vidéos.

## Sur d'autres sites

La jauge et la séquence n'ont rien de propre à X (le téléchargement des
vidéos, si : il ne se lance que sur x.com et twitter.com). Pour les appliquer
ailleurs, ajouter une ligne `@match` dans l'en-tête, par exemple :

```
// @match       https://www.instagram.com/*
// @match       https://www.reddit.com/*
```

## Télécharger les vidéos

Un bouton **⬇** en haut à droite de chaque vidéo (et de chaque GIF) des posts
X : fil, profils, page d'un post, posts cités. Un clic enregistre le MP4
complet, son compris, dans la **meilleure qualité** que X propose (jusqu'à la
4K), sous le nom `compte_numéro-du-post.mp4` (`_1`, `_2`… quand un post a
plusieurs vidéos), dans le sous-dossier **`x.com`** des téléchargements. Le clic n'ouvre pas le post et ne met pas la vidéo en pause.

| Bouton | Signification |
| --- | --- |
| flèche sur fond sombre | prêt ; bleu au survol, l'infobulle dit combien il en reste |
| `…` puis `37 %` | téléchargement en cours |
| coche sur fond vert | vidéo déjà téléchargée ; cliquer pour la télécharger à nouveau |
| rouge `!` | échec ; l'infobulle donne la raison, la version du script et l'étape qui a manqué ; cliquer pour réessayer |
| gris, `8/8` | limite atteinte : rien n'est téléchargé |

**La coche verte reste** (v5.7) : après un rechargement, dans les autres onglets,
et partout où la même vidéo réapparaît (fil, page du post, citation). Le script
retient les 2 000 dernières vidéos (`trop:telechargees`, dans le navigateur) ;
effacer les données de x.com efface les coches. La liste part de zéro : les
vidéos téléchargées avant la v5.7 n'ont pas de coche. Télécharger à nouveau
compte dans la limite comme un premier téléchargement.

**8 vidéos au plus par jauge.** Le compteur (`trop:videos`, partagé entre
onglets) compte chaque téléchargement lancé ; un échec est rendu. Il revient à
zéro en même temps que la jauge : à la fin d'un TROP, ou après 2 h 15 d'affilée
loin de X.

**Le dossier `x.com`.** Une page ne choisit pas où le navigateur range un
fichier ; un gestionnaire de scripts, si : le script enregistre par
`GM_download` sous le nom `x.com/compte_numéro.mp4`. Violentmonkey ne respecte
ce sous-dossier qu'avec l'option **Use browser download API** (voir
[Installation](#installation)) : c'est alors le navigateur lui-même qui
télécharge le MP4, avec sa progression dans la barre de téléchargements, et il
crée le dossier au premier fichier. Sans l'option, Violentmonkey récupère le
fichier puis l'enregistre de son côté, et le navigateur remplace le `/` par
`_`.

**Quand TROP tombe pendant un téléchargement**, celui-ci va jusqu'au bout : il
se fait hors de la page (navigateur ou Violentmonkey), le verrouillage n'y
touche pas. Le panneau ne le suit pas, le navigateur s'en charge.

**D'où viennent les fichiers.** La vidéo que X affiche arrive en petits
morceaux (HLS, adresse `blob:`) : inutilisable telle quelle. Mais les adresses
des MP4 complets, dans toutes les qualités, existent ailleurs. Le script les
cherche à ces endroits :

1. **dans le magasin de données de la page** (v5.8.1) : depuis fin décembre
   2026, la nouvelle appli de X (« x-web ») range tout dans un magasin Relay,
   et les propriétés React n'en gardent que des références (`tweet.__id`,
   `media.__id`). Le script remonte depuis la vidéo jusqu'à l'environnement
   Relay, puis suit les liens : post → `media_entities2` → `video_info` →
   `variants`. Connecté ou non. Si la vidéo n'est pas dans les médias du post
   (publicité, carte…), il cherche son numéro de fichier dans tout le magasin
   et prend la plus grande image (v5.8.2) ;
2. **dans les propriétés de la page** (v5.5, ancienne appli de X, essayée
   d'abord) : connecté, x.com garde l'objet du post dans les propriétés React
   de l'`<article>` (`memoizedProps.tweet`), avec
   `extended_entities.media[].video_info`. Rien à demander à personne.
   Dans Firefox, ces objets de la page refusent les fonctions du script
   (`filter`, `sort` → « Permission denied to access object ») : le script en
   recopie d'abord les parties utiles par le `JSON.stringify` de la page (v5.5.2) ;
3. **pour un GIF**, le MP4 porte la même clé que l'image d'attente :
   `…/tweet_video_thumb/<CLÉ>` → `video.twimg.com/tweet_video/<CLÉ>.mp4`,
   connecté ou non ;
4. **en dernier recours**, le service des tweets intégrés,
   `cdn.syndication.twimg.com/tweet-result?id=<numéro>`. Depuis décembre 2026,
   X le refuse (403 « Forbidden ») aux requêtes qui n'ont pas la signature
   brouillée de son widget officiel : il ne sert presque plus.

La `<video>` cliquée est reliée à son média par son image d'attente
(`poster`), qui porte la même clé que la vignette du média ; le MP4 au plus
haut débit est enregistré par `GM_download`.

x.com n'a pas le droit de lire ce service (CORS, CSP) : le script passe par
`GM_xmlhttpRequest`, d'où `@grant GM_xmlhttpRequest` et les deux `@connect`
(le second sert à Violentmonkey quand l'option est décochée).

**Limites** : la 4K pèse lourd (72 Mo pour la vidéo de l'essai) ; sans
l'option, elle passe en mémoire avant d'être enregistrée. Un post protégé,
supprimé ou réservé aux adultes peut manquer au service public (bouton rouge).
Un **direct**, ou sa rediffusion, donne le bouton rouge : X n'en fournit pas de
MP4, seulement des morceaux.

## Choix d'implémentation

- **`@run-at document-start`** : l'écran est noir avant même que le fil
  s'affiche, pas le temps d'apercevoir le moindre tweet. Selon le gestionnaire,
  `<html>` n'existe pas encore à ce moment-là : le script attend sa création.
- **Écouteurs en capture sur `window`**, posés avant ceux du site, avec
  `preventDefault()` + `stopImmediatePropagation()`.
- **Aucun `innerHTML`** (x.com impose les Trusted Types) et styles via une
  feuille construite (`CSSStyleSheet`), que la CSP `style-src` ne bloque pas.
- **Les éclats** : chaque lettre est découpée depuis un point d'impact par des
  rayons et deux anneaux irréguliers ; chaque case devient une copie de la
  lettre découpée par `clip-path`. Les points sont partagés entre cases
  voisines, les morceaux s'emboîtent donc exactement. Les fissures sont
  tracées en noir par-dessus : invisibles sur le fond noir, elles n'apparaissent
  que sur le blanc des lettres. Le hasard de la découpe est un générateur à
  graine (mulberry32), pour que tous les onglets brisent la lettre pareil.
- **Filet de sécurité** : si une erreur survient pendant l'animation, la page
  est aussitôt débloquée. X n'est jamais rendu inutilisable.

## Vérifié

x.com n'étant pas accessible depuis l'environnement de test, vérifié dans
Chromium sur une page qui en reproduit les contraintes (CSP stricte sur les
styles et les polices, Trusted Types, champ de saisie en `autofocus`) :

- pendant la séquence : 0 touche, 0 clic, 0 défilement parviennent à la page ;
  rien n'est saisi dans le champ ;
- (v3, séquence de 20 s de l'époque) fin mesurée à 20,8 s après la navigation
  (0,5 s de chargement + 20 s), puis clavier, clic et défilement refonctionnent,
  `<html>` et `<body>` retrouvent leur état d'origine ;
- durée totale (v4.3) : portée à 10 min (`DUREE_TOTALE = 600 s`) ; la casse et le
  fondu gardent leur rythme (final ~25 s, de 575 s à 600 s), c'est la montée des
  battements qui s'étire. Recalcul de la chronologie vérifié ; le rendu sur 10 min
  réelles n'a pas été rejoué en navigateur ;
- 15 min et bris lent (v4.4, Chrome headless sur une page locale, séquence
  rejointe à différents instants) : battements à 60 s, T à peine fendu à 182 s,
  de plus en plus fissuré à 260 s et 330 s, éclats en chute à 355 s, « ROP »
  seul à 356 s, O fissuré à 700 s, fondu à 898 s, page rendue à 900 s. Les
  fissures pas encore ouvertes ne se devinent pas (la lettre intacte reste
  dessous jusqu'à la chute) ;
- jauge (v4.2 : logique simulée hors navigateur, horloge et visibilité
  pilotées) : 300 s à regarder remplissent ~300 s ; 60 s à défiler en ajoutent
  120 (60 + 60 de surcoût, ×2) ; en quittant l'onglet, la jauge se vide d'une
  seconde par seconde (le surcoût d'abord) et revient à 0 [remplacé en v4.6] ; deux « onglets » qui
  avancent la même seconde ne la comptent qu'une fois. Le déroulé de la séquence
  TROP lui-même n'a pas été rejoué en v4.2 (inchangé depuis v4) ;
- jauge sans vidange (v4.6, Chrome headless, focus émulé, localStorage préparé) :
  revenir après 10 min sans onglet X n'ajoute rien (100 → 102 s en 2 s de
  regard ; avant correction : 702) ; jauge pleine → TROP et récupération fixée à
  3 600 s (15 min de séquence + 45 min) ; TROP relancé pendant l'attente : jauge
  toujours pleine, heure de récupération inchangée ; attente écoulée → jauge à 0 ;
- articles (v4.9, sur le vrai x.com, non connecté, script injecté, focus
  émulé) : en 6 s, la jauge reste à 100 s sur la page du tweet-article et sur
  l'article plein écran (voyant ARTICLE), et passe à 105 s sur un tweet normal ;
- décompte d'absence (v4.8, Chrome headless, focus émulé ou non) : retour après
  44 min → jauge intacte (600 → 602 s) ; retour après 46 min → jauge à 0 ;
  fenêtre visible sans focus depuis 10 min → jauge inchangée, panneau
  « Rendu dans 34:57 » ; sans focus depuis 46 min → jauge à 0 ;
- 45 min (v4.7, Chrome headless, séquence rejointe à différents instants) :
  battements à 120 s, choc du T à 541 s, T de plus en plus fissuré à 700, 900 et
  1070 s, « ROP » seul à 1076 s, choc du R à 1079 s, O fissuré à 2000 s, fondu à
  2698 s, page rendue à 2701 s. Cohérence : la même séquence chargée deux fois,
  en 1440 × 900 puis en 900 × 700, montre le même motif de fissures ; une
  séquence au début différent en montre un autre ;
- bris lettre par lettre (v4, quand la séquence durait 44,8 s) : à 21,6 s le T
  tombe, à 24,5 s « ROP » est intact (pause), à 39,6 s le P tombe ; page rendue à
  44,8 s. En v4.3 le même final se joue de 575 s à 600 s ;
- (v3) captures à chaque étape (entrée, battements, fissures, chute, fondu), en
  1440 × 900 et en portrait 390 × 844 : le mot tient dans la largeur.
- nouvelle appli de X (v5.8.1, 2027-01-02, vrai x.com, non connecté) : la v5.8.0
  y donne le bouton rouge, « HTTP 403 ». Avec la v5.8.1, Firefox et le vrai
  Violentmonkey 2.49 (sans l'option « Use browser download API ») : vidéo de
  35 Mo et GIF enregistrés, taille exacte. Chromium, `GM_download` simulé : les
  deux vidéos 4K d'un même post (`_1`, `_2`), image d'attente personnalisée,
  fils de profils ; rediffusion d'un direct → bouton rouge, message clair.
  v5.8.2, mêmes navigateurs : vidéos dans un post cité (fichier au nom de
  l'auteur cité ; la v5.8.1 échouait dans un fil, « numéro du post
  introuvable »), recherche dans tout le magasin avec le post caché exprès.
  Non rejoué : connecté, et une vraie publicité.
- coche verte (v5.7, 2026-12-24, Chromium sans fenêtre, fausse page x.com et
  `GM_download` simulé) : la coche remplace la flèche à la fin, reste après 3 s
  et après rechargement, apparaît dans un second onglet ; un nouveau clic
  relance le téléchargement et compte ; échec → rouge puis coche ; à 10/10,
  clic refusé puis coche. Non rejoué sur le vrai x.com ni dans Violentmonkey.
- MP4 lus dans la page (v5.5, 2026-12-19) : `tweet-result` renvoie 403 même
  avec le jeton et des paramètres au hasard (le widget officiel ajoute des
  paramètres et en-têtes calculés par du code brouillé). Firefox de test
  **déconnecté** : la GIF d'un post NASA arrive sous
  `x.com_NASA_2131513609939272163.mp4`, bouton vert. Connecté (Chrome de Mik,
  même code exécuté dans la page, sans le script installé) : 4 vidéos du fil
  sur 4 retrouvées par leur `poster`, MP4 1920×1080 et bon compte. Non rejoué :
  le clic sur le bouton dans un navigateur connecté, et le passage par
  `wrappedJSObject` dans Firefox.
- lecture dans la page sous Firefox (v5.5.2, 2026-12-19) : chez Mik, connecté,
  le bouton échouait avec « Permission denied to access object ». Reproduit à
  l'identique dans le Firefox de test (Violentmonkey, injection `content`, faux
  `<article>` React créé par la page) ; avec la recopie, les vraies fonctions
  `postDeLaPage` + `videosDuPost` rendent le bon compte et le MP4 du plus haut
  débit. Non rejoué : le clic sur un vrai post connecté.
- dossier `x.com` (v5.2, 2026-12-16, même Firefox, Firefox 162) : option
  décochée, la vidéo d'un post arrive à la racine sous
  `x.com_NASA_2131513609939272163.mp4`, bouton vert, compteur à 1. Option
  cochée : **non vérifié de bout en bout**, l'autorisation « downloads » n'a
  pas pu être accordée par script dans le profil de test ; vérifié en revanche
  que l'API de Firefox accepte `x.com/nom.mp4` (chaque partie du chemin passe
  `DownloadPaths.sanitize` inchangée).
- panneau sans suivi des téléchargements (v5.1, 2026-12-15, même Firefox) :
  hors TROP, « ⬇ 9 / 20 vidéos » seul sur sa ligne ; pendant le TROP, la ligne
  a disparu (« Rendu dans 119:56 », « jauge rendue à la fin ») ; après, le
  compteur est à 0 et la ligne revient dès qu'une vidéo est comptée ; un
  téléchargement réel passe le compteur de 3 à 4 (MP4 valide).
- vidéos (v5.0, 2026-12-15, Firefox avec le vrai Violentmonkey 2.49, x.com non
  connecté, focus simulé via `trop:vu`) : panneau et boutons posés malgré le
  passage en `@grant GM_xmlhttpRequest` ; vidéo 4K d'un post (72 Mo) lancée,
  TROP déclenché à 10 % (jauge mise à 900 s) : le panneau affiche « en cours
  30 % » par-dessus la scène, le fichier est enregistré en entier (MP4 valide)
  en ~6 s ; compteur à 1. Fin de l'attente simulée → compteur et jauge à 0.
  Compteur à 20 : bouton gris « 20/20 », infobulle de limite, aucun fichier ;
  à 19 : vidéo téléchargée, compteur à 20, clic suivant refusé. Non rejoué :
  un échec réel (compteur rendu), connecté, Chrome. Avant la fusion (script
  séparé, Chrome, 2026-12-12) : vidéo d'une réponse (1080×1920, 25 Mo) et GIF
  enregistrés sous le bon nom.

Pas pu être vérifié ici : le rendu avec la vraie Futura (absente de Linux ; le
mécanisme `local()` a été validé avec une autre police installée) et la
cohabitation avec Minimal Twitter sur le vrai x.com.
