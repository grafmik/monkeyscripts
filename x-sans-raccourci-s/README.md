# X : la touche S n'ouvre plus le menu Partager (ni X, ni R)

Trois touches par défaut de Speeder / MikSpeeder font autre chose sur X :

| Touche | Speeder | X |
| --- | --- | --- |
| **S** | ralentir | ouvre le menu Partager du post |
| **X** | avancer | bloque ou débloque l'auteur du post |
| **R** | vitesse normale | ouvre une réponse au post |

Avec le script, X ne reçoit plus ces touches. Speeder, si. Partager, bloquer et
répondre marchent toujours à la souris, et les autres raccourcis de X (J, K, L,
T, B, O, U) ne changent pas.

Le nom du script ne parle que de S, la seule touche de la v1.0.0 : le changer en
ferait un autre script pour Violentmonkey, à réinstaller à la main.

## Installation

Violentmonkey → ouvrir
[le script](https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/x-sans-raccourci-s/x-sans-raccourci-s.user.js)
et cliquer sur « Installer ». Actif sur `x.com`, `twitter.com` et
`mobile.x.com`.

Pour cacher une autre touche à X, l'ajouter à la liste `TOUCHES` du script.

## Comment ça marche

Une touche descend de `window` vers la page, puis remonte. Speeder l'écoute sur
`window`, à la descente ; X l'écoute sur `document`. Le script l'arrête sur
`document`, à la descente : après Speeder, avant X.

Il ne fait rien dans un champ de saisie (les touches restent des lettres), ni
avec Ctrl, Cmd ou Alt.

## Vérifié

Le 2026-12-26 (v1.1.0), dans le Firefox de test de Playwright, sur
`x.com/BoringBiz_` déconnecté, avec MikSpeeder 6.1.1.5 et de vraies frappes
clavier. X n'active ses raccourcis de post qu'une fois connecté : S, X, R et J
ont donc été enregistrés à la main dans son propre gestionnaire de raccourcis.

| Touche | Effet de Speeder, avec et sans le script | X la reçoit sans le script | X la reçoit avec |
| --- | --- | --- | --- |
| S | 1 → 0,9 → 0,8 | oui | non |
| R | retour à 1 | oui | non |
| X | avance de 10 s | oui | non |
| J | aucun | oui | oui |

Les trois lettres s'écrivent normalement dans une zone de texte, en minuscules
et en majuscules (v1.0.0, avec S seul : aussi dans un champ simple et un champ
de texte riche).

Non vérifié : sur un compte connecté, et installé par Violentmonkey.
