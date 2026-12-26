# X : la touche S n'ouvre plus le menu Partager

Sur X, la touche **S** ouvre le menu Partager du post affiché (« Envoyer via
X Chat », « Copier le lien », « Poster la vidéo »). C'est aussi la touche
« ralentir » de Speeder / MikSpeeder : à chaque ralentissement, le menu
s'ouvrait par-dessus la vidéo.

Avec le script, X ne reçoit plus cette touche. Speeder, si. Le bouton Partager
marche toujours à la souris, et les autres raccourcis de X ne changent pas.

## Installation

Violentmonkey → ouvrir
[le script](https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/x-sans-raccourci-s/x-sans-raccourci-s.user.js)
et cliquer sur « Installer ». Actif sur `x.com`, `twitter.com` et
`mobile.x.com`.

## Comment ça marche

Une touche descend de `window` vers la page, puis remonte. Speeder l'écoute sur
`window`, à la descente ; X l'écoute sur `document`. Le script l'arrête sur
`document`, à la descente : après Speeder, avant X.

Il ne fait rien dans un champ de saisie (S reste une lettre), ni avec Ctrl, Cmd
ou Alt.

## Vérifié

Le 2026-12-26, dans le Firefox de test de Playwright, sur `x.com/BoringBiz_`
déconnecté, avec MikSpeeder 6.1.1.5 et de vraies frappes clavier. X n'active
ses raccourcis de post qu'une fois connecté : S a donc été enregistré à la main
dans son propre gestionnaire de raccourcis.

| | Vitesse après S | X reçoit S | X reçoit J |
| --- | --- | --- | --- |
| Sans le script | 1 → 0,9 | oui | oui |
| Avec le script | 1 → 0,9 | non | oui |

« s » et « S » s'écrivent normalement dans un champ, une zone de texte et un
champ de texte riche.

Non vérifié : sur un compte connecté, et installé par Violentmonkey.
