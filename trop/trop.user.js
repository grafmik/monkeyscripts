// ==UserScript==
// @name        TROP : pause forcée à la Gaspar Noé
// @namespace   Violentmonkey Scripts
// @version     5.8.2
// @downloadURL https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/trop/trop.user.js
// @updateURL   https://github.com/grafmik/monkeyscripts/raw/refs/heads/main/trop/trop.user.js
//
// @match       https://x.com/*
// @match       https://twitter.com/*
// @match       https://mobile.x.com/*
// @run-at      document-start
// @noframes
// @grant       GM_xmlhttpRequest
// @grant       GM_download
// @connect     cdn.syndication.twimg.com
// @connect     video.twimg.com
//
// @author      Mik
// @description Après 14 minutes passées sur x.com (défiler les consomme 2 fois plus vite ; 2 h 15 d'affilée loin de X les rendent ; lire un article X, ou un post mis « en lecture » d'un clic, ne compte pas et reste possible pendant le TROP), bloque tous les onglets à la fois pendant 2 h 15 : « TROP » plein écran en blanc sur noir, qui bat comme un cœur, puis se brise lettre par lettre. Compte à rebours en haut à droite. Ajoute aussi un bouton « télécharger » sur chaque vidéo et GIF des posts (MP4 en meilleure qualité, rangé dans Téléchargements/x.com, 8 vidéos au plus par jauge de 14 minutes ; coche verte sur celles déjà téléchargées).
// ==/UserScript==
// Mise à jour : installer depuis le lien @downloadURL ci-dessus (pas depuis un
// fichier local, que Violentmonkey ne relit jamais). Il revérifie ce lien chaque
// jour ; pour forcer : tableau de bord → « Vérifier les mises à jour ». Une
// version n'est prise que si @version augmente. Recharger ensuite les onglets
// déjà ouverts : ils gardent l'ancienne version.

(function() {
    'use strict';

    // La jauge et la séquence n'ont rien de propre à x.com (pour d'autres sites,
    // ajouter des @match) ; le téléchargement des vidéos, en fin de script, si.

    const MOT = 'TROP';
    const LARGEUR = 0.97;       // part de la largeur de l'écran occupée par le mot
    // Déclenchement : une jauge de BUDGET_MIN minutes. Chaque seconde passée sur X
    // (un onglet au premier plan) la remplit d'une seconde, une seconde passée à y
    // défiler de COUT_DEFILEMENT. Pleine → TROP, qui dure ATTENTE_MIN minutes :
    // c'est l'attente. À la fin, la jauge revient à zéro. Quitter X ne la vide pas
    // peu à peu, mais rester ATTENTE_MIN minutes D'AFFILÉE loin de X la remet à
    // zéro aussi ; revenir avant annule ce décompte.
    const BUDGET_MIN = 14;
    const COUT_DEFILEMENT = 2;
    const ATTENTE_MIN = 135;
    // Chronologie, en secondes depuis le début de la séquence. 135 minutes en tout,
    // en cinq parts égales : ~27 min où le mot bat et tremble, puis 27 min par
    // lettre — elle se fissure lentement, une fissure après l'autre, de plus en
    // plus vite, jusqu'à ce que ses éclats tombent —, puis le fondu.
    const DUREE_TOTALE = ATTENTE_MIN * 60;   // 135 minutes en tout
    const T_ENTREE = 0.9;       // zoom d'entrée des lettres
    const ECART_FISSURE = DUREE_TOTALE / (MOT.length + 1);  // 27 min par lettre
    const PAUSE_LETTRES = 3;    // silence entre la chute d'une lettre et la lettre suivante
    const DUREE_CHUTE = 1.8;    // de la chute des éclats à leur disparition
    const DUREE_BRIS = ECART_FISSURE - PAUSE_LETTRES;  // de la première fissure au dernier éclat
    const T_AVANT_CHUTE = DUREE_BRIS - DUREE_CHUTE;    // la lettre se fissure pendant ~26 min 55
    const DUREE_FONDU = 3.8;    // du dernier éclat à la page rendue
    // Durée du final, de la première fissure à la page rendue (~108 min)
    const DUREE_FINAL = (MOT.length - 1) * ECART_FISSURE + DUREE_BRIS + DUREE_FONDU;
    const T_FISSURE = DUREE_TOTALE - DUREE_FINAL;   // première lettre qui se fissure (~27 min)
    const T_COEUR = T_FISSURE - 0.3;                // fin des battements, juste avant
    const T_FONDU = T_FISSURE + (MOT.length - 1) * ECART_FISSURE + DUREE_BRIS;  // le noir s'efface
    const T_FIN = DUREE_TOTALE;   // la page est rendue à l'utilisateur
    const BPM_DEBUT = 58, BPM_FIN = 104;  // le cœur s'emballe
    const IMAGES_PAR_S = 24;    // le tremblement saute comme une pellicule

    // Futura Extra Bold Condensed : la fonte des affiches de « Seul contre tous »
    // et des génériques d'« Enter the Void » et de « Climax ». Chargée depuis les
    // polices installées (macOS la fournit) : un local() ne télécharge rien, donc
    // la CSP de x.com (font-src) ne peut pas le bloquer. Sinon, repli sur Impact.
    const NOMS_FUTURA = [
        'Futura-CondensedExtraBold', 'Futura Condensed ExtraBold',
        'FuturaPT-CondExtraBold', 'Futura PT Cond Extra Bold',
        'FuturaStd-ExtraBoldCond', 'Futura Std Extra Bold Condensed',
        'FuturaBT-ExtraBlackCondensed', 'Futura XBlkCn BT',
    ];
    const POLICE = `'TropNoe', 'Futura', 'Impact', 'Haettenschweiler', 'Arial Narrow', sans-serif`;

    // --- Stockage partagé entre onglets --------------------------------------------
    // localStorage du site, commun à tous ses onglets ; repli en mémoire s'il est
    // inaccessible (l'onglet fonctionne alors seul).
    const memoire = {};
    const lire = cle => {
        try { return localStorage.getItem(cle); } catch (e) { return memoire[cle] ?? null; }
    };
    const ecrire = (cle, v) => {
        memoire[cle] = v;
        try { localStorage.setItem(cle, v); } catch (e) { /* onglet isolé */ }
    };
    const num = cle => Number(lire(cle)) || 0;
    const CLE = 'trop:debut';
    const CLE_BASE = 'trop:base', CLE_SURCOUT = 'trop:surcout', CLE_MAJ = 'trop:maj';
    const CLE_VU = 'trop:vu', CLE_DEFILE_VU = 'trop:defileVu';
    const CLE_ARTICLE_VU = 'trop:articleVu';   // dernier instant où un article était lu
    // Posts mis « en lecture » par le bouton du panneau (sur la page d'un post) :
    // comme un article, ils figent la jauge tant que leur page est affichée.
    const CLE_LECTURES = 'trop:lectures';      // numéros des posts en lecture (JSON)
    const CLE_LECTURE_VU = 'trop:lectureVu';   // dernier instant où l'un d'eux était affiché
    const LECTURES_MAX = 200;                  // on oublie les plus anciens au-delà
    const CLE_RECUP = 'trop:recup';   // heure où la jauge revient à zéro (0 : pas épuisée)
    // Vidéos téléchargées depuis que la jauge est revenue à zéro : au plus
    // VIDEOS_MAX par jauge de BUDGET_MIN minutes, remis à zéro avec elle.
    const CLE_VIDEOS = 'trop:videos';
    const VIDEOS_MAX = 8;
    // Vidéos déjà enregistrées, pour leur coche verte (clés, JSON). Contrairement
    // au compteur, cette liste survit à la jauge.
    const CLE_TELECHARGEES = 'trop:telechargees';
    const TELECHARGEES_MAX = 2000;             // on oublie les plus anciennes au-delà
    const lireDebut = () => num(CLE);
    const BUDGET_S = BUDGET_MIN * 60;
    const GRACE_MS = 1500;      // au-delà de ce silence, plus aucun onglet au premier plan

    let enCours = false;        // une séquence tourne dans cet onglet

    // « Regarder X », c'est l'onglet au premier plan ET sa fenêtre active. Le seul
    // visibilityState ne suffit pas : changer de bureau (Space, geste à trois
    // doigts) ou passer sur une autre appli laisse l'onglet « visible » mais fait
    // perdre le focus à la fenêtre — document.hasFocus() le voit, pas la visibilité.
    const auPremierPlan = () => document.visibilityState === 'visible' && document.hasFocus();

    // --- Jauge partagée entre onglets --------------------------------------------
    // Un seau de BUDGET_S secondes : CLE_BASE = temps regardé (une seconde par
    // seconde), CLE_SURCOUT = le surcoût du défilement par-dessus. Il se remplit
    // tant qu'un onglet du site est au premier plan (CLE_VU, rafraîchi chaque
    // seconde par les onglets actifs). Le quitter ne la vide pas peu à peu : elle
    // revient à zéro à l'heure CLE_RECUP (la fin du TROP), ou après ATTENTE_MIN
    // minutes d'affilée sans aucun onglet au premier plan (CLE_VU trop ancien) ;
    // revenir avant remet ce décompte à zéro, puisque CLE_VU est rafraîchi.
    // Une seule horloge (CLE_MAJ) avance le solde : le premier onglet qui s'éveille
    // consomme le temps écoulé puis repousse l'horloge, les autres voient alors
    // dt ≈ 0 — rien n'est compté deux fois, quel que soit le nombre d'onglets.
    const consommation = () => ({regard: num(CLE_BASE), surcout: num(CLE_SURCOUT)});

    // Lire un article X (format long, 30 min de lecture parfois) ne remplit pas la
    // jauge : c'est de la lecture, pas du fil. Un article se reconnaît (relevé sur
    // x.com le 2026-11-14, aussi sans être connecté) :
    // - en plein écran, à son adresse : /<compte>/article/<id> ou /i/article/<id> ;
    // - dans la page du tweet /<compte>/status/<id>, aux liens vers
    //   /<compte>/article/<MÊME id> (titre, images). Un tweet qui en cite un
    //   autre, ou un article dans le fil, porte un autre id : pas de faux positif.
    function lectureArticle() {
        const p = location.pathname;
        if (/\/article\/\d+/.test(p)) return true;
        const m = p.match(/\/status\/(\d+)/);
        return !!m && !!document.querySelector(`a[href*="/article/${m[1]}"]`);
    }

    // Un post ordinaire (pas un article) peut aussi être lu sans compter : sur sa
    // page /<compte>/status/<id>, le bouton du panneau le met « en lecture ». Le
    // choix est retenu (CLE_LECTURES, commun aux onglets) : revenir plus tard sur
    // ce post fige encore la jauge, tant qu'on ne l'a pas remis à compter.
    const postAffiche = () => (location.pathname.match(/\/status\/(\d+)/) || [])[1] || null;
    function lectures() {
        try { return JSON.parse(lire(CLE_LECTURES)) || []; } catch (e) { return []; }
    }
    const enLecture = () => { const id = postAffiche(); return !!id && lectures().includes(id); };
    function basculerLecture() {
        const id = postAffiche();
        if (!id || enCours) return;
        const avant = lectures();
        const mettre = !avant.includes(id);
        const ids = avant.filter(x => x !== id);
        if (mettre) ids.push(id);
        ecrire(CLE_LECTURES, JSON.stringify(ids.slice(-LECTURES_MAX)));
        // Effet immédiat, sans attendre le tic suivant (ni la fin de GRACE_MS)
        ecrire(CLE_LECTURE_VU, mettre ? String(Date.now()) : '0');
        toutVerifier();
    }

    function avancer() {
        const now = Date.now();
        // Regardé = un onglet était déjà au premier plan au tic précédent. Lu AVANT
        // de marquer celui-ci : sinon, en rouvrant X, tout le temps passé sans
        // onglet ouvert (horloge figée depuis) serait compté comme regardé.
        const absence = now - num(CLE_VU);
        const regarde = absence < GRACE_MS;
        if (auPremierPlan() && !enCours) {
            ecrire(CLE_VU, String(now));
            if (lectureArticle()) ecrire(CLE_ARTICLE_VU, String(now));
            else if (enLecture()) ecrire(CLE_LECTURE_VU, String(now));
        }
        // Un article, ou un post mis en lecture, est à l'écran
        const fige = now - num(CLE_ARTICLE_VU) < GRACE_MS || now - num(CLE_LECTURE_VU) < GRACE_MS;
        const maj = num(CLE_MAJ) || now;
        let dt = (now - maj) / 1000;
        if (dt <= 0) { ecrire(CLE_MAJ, String(now)); return; }
        if (dt > 3600) dt = 3600;   // après une veille machine : au plus 1 h d'un coup
        let base = num(CLE_BASE), surcout = num(CLE_SURCOUT);
        const recup = num(CLE_RECUP);
        if (recup && now >= recup) {
            base = 0; surcout = 0;                                   // l'attente est finie : jauge rendue
            ecrire(CLE_VIDEOS, '0');
            ecrire(CLE_RECUP, '0');
        } else if (enCours || recup) {
            // pendant la séquence, ou jauge épuisée en attente : solde gelé
        } else if (absence >= ATTENTE_MIN * 60000) {
            base = 0; surcout = 0;                                   // 2 h 15 loin de X : jauge rendue
            if (num(CLE_VIDEOS)) ecrire(CLE_VIDEOS, '0');
        } else if (fige) {
            // on lit un article ou un post en lecture : jauge figée (ni remplie,
            // ni décompte d'absence)
        } else if (regarde) {
            base += dt;                                              // on regarde X : +1 s/s
            if (now - num(CLE_DEFILE_VU) < GRACE_MS) surcout += dt * (COUT_DEFILEMENT - 1);
        }
        // on a quitté X depuis moins de ATTENTE_MIN : rien ne bouge
        ecrire(CLE_BASE, String(base));
        ecrire(CLE_SURCOUT, String(surcout));
        ecrire(CLE_MAJ, String(now));
    }

    // --- Mesure du défilement -----------------------------------------------------
    // Un défilement de l'utilisateur (molette, tactile, ou clavier/ascenseur juste
    // avant) marque l'instant : tant qu'il dure, la jauge monte COUT_DEFILEMENT fois
    // plus vite. Rien de X n'est intercepté.
    let dernierGeste = -Infinity;
    function noterDefilement() {
        if (!auPremierPlan() || enCours) return;
        const now = String(Date.now());
        ecrire(CLE_VU, now);
        ecrire(CLE_DEFILE_VU, now);
        majCompteur();
    }
    ['wheel', 'touchmove'].forEach(t =>
        window.addEventListener(t, noterDefilement, {capture: true, passive: true}));
    // Clavier (espace, j/k, flèches) ou ascenseur : le « scroll » qui suit est
    // bien un défilement de l'utilisateur, pas un repositionnement fait par X.
    ['keydown', 'pointerdown'].forEach(t =>
        window.addEventListener(t, () => { dernierGeste = performance.now(); }, {capture: true, passive: true}));
    window.addEventListener('scroll', () => {
        if (performance.now() - dernierGeste < 1000) noterDefilement();
    }, {capture: true, passive: true});

    // --- Déclenchement synchronisé ----------------------------------------------------
    // - une séquence est en cours : l'onglet la rejoint, calé sur la même horloge,
    //   et affiche exactement la même image ;
    // - la jauge est pleine : l'onglet VISIBLE en lance une nouvelle, note le
    //   moment où la jauge sera rendue (la fin de la séquence), et l'événement
    //   « storage » fait démarrer tous les autres onglets au même instant.
    // Un article, ou un post en lecture, reste lisible pendant le TROP : l'onglet
    // qui l'affiche lève le voile (arreterRituel), et le rejoint, là où en est la
    // séquence, dès qu'il affiche autre chose (fil, autre post).

    // La séquence partagée court (de CLE jusqu'à la page rendue)
    const phaseTrop = () => Date.now() - lireDebut() < T_FIN * 1000;
    const pageLisible = () => lectureArticle() || enLecture();
    let arreterRituel = null;

    function verifier() {
        const html = document.documentElement;
        if (!html) return;
        if (enCours) {
            if (arreterRituel && pageLisible()) arreterRituel();
            return;
        }
        let debut = lireDebut();
        const maintenant = Date.now();
        if (maintenant - debut >= T_FIN * 1000) {
            const {regard, surcout} = consommation();
            if (document.visibilityState !== 'visible' || regard + surcout < BUDGET_S) return;
            debut = maintenant;
            if (!num(CLE_RECUP)) ecrire(CLE_RECUP, String(maintenant + T_FIN * 1000));
            ecrire(CLE, String(debut));
        }
        if (pageLisible()) return;   // la séquence court, mais pas sur cette page
        enCours = true;
        arreterRituel = rituel(html, debut, () => { enCours = false; arreterRituel = null; });
    }

    // Police chargée une fois pour toutes (quelques ms au plus)
    let policePrete = Promise.resolve();
    try {
        const futura = new FontFace('TropNoe', NOMS_FUTURA.map(n => `local('${n}')`).join(', '),
                                    {weight: '800', stretch: 'condensed'});
        document.fonts.add(futura);
        policePrete = Promise.race([futura.load(), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
    } catch (e) { /* pas d'API FontFace : la pile de repli prend le relais */ }

    // --- Compte à rebours ------------------------------------------------------------
    // En haut à droite : le temps avant le prochain TROP si l'on reste à regarder
    // sans défiler, soit tout bonnement ce qui reste à remplir dans la jauge.
    // Il descend d'une seconde par seconde quand on regarde, deux fois plus vite
    // quand on défile, et ne remonte pas quand on quitte X.
    function secondesAvantTrop({regard, surcout}) {
        return Math.max(0, BUDGET_S - regard - surcout);
    }
    const duree = s => {
        s = Math.max(0, Math.round(s));
        return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    };

    // Un panneau, une jauge : la barre se remplit du temps passé à regarder (blanc)
    // et de ce que le défilement a coûté en plus (rouge). Le voyant « ×2 » s'allume
    // tant qu'on défile, et le titre vire au rouge dans la dernière minute.
    // Même blindage que la scène : enfant de <html>, shadow root fermé, et
    // transparent aux clics (pointer-events: none) pour ne rien gêner sur X.
    let hoteCompteur = null, ui = null;
    // Le panneau vit dans le top layer (popover), comme la scène du TROP : il
    // reste ainsi visible par-dessus, à condition d'y entrer APRÈS elle
    // (remonterCompteur, appelé au début de chaque séquence). Les styles du
    // popover par défaut (cadre centré, fond, bordure) sont neutralisés.
    function afficherCompteur() {
        if (!hoteCompteur.popover) {
            const style = {
                all: 'initial', position: 'fixed', inset: 'auto', top: '0', right: '0',
                width: '0', height: '0', margin: '0', padding: '0', border: '0',
                background: 'transparent', overflow: 'visible', display: 'block',
                'pointer-events': 'none',
            };
            for (const [p, v] of Object.entries(style)) hoteCompteur.style.setProperty(p, v, 'important');
            try { hoteCompteur.popover = 'manual'; } catch (e) { /* pas de popover */ }
        }
        try { if (!hoteCompteur.matches(':popover-open')) hoteCompteur.showPopover(); } catch (e) { /* le z-index suffira */ }
    }
    function remonterCompteur() {
        if (!hoteCompteur) return;
        try { hoteCompteur.hidePopover(); } catch (e) { /* pas de popover */ }
        afficherCompteur();
        majCompteur();
    }
    function majCompteur() {
        const html = document.documentElement;
        if (!html) return;
        if (!hoteCompteur) {
            hoteCompteur = document.createElement('trop-compteur');
            const racine = hoteCompteur.attachShadow({mode: 'closed'});
            const CSS = `
    .panneau {
        position: fixed; top: 8px; right: 8px; z-index: 2147483646; min-width: 210px;
        padding: 6px 10px 8px; border-radius: 8px; background: rgba(0,0,0,.8); color: #fff;
        font-variant-numeric: tabular-nums; pointer-events: none; user-select: none;
        box-shadow: 0 2px 10px rgba(0,0,0,.25);
    }
    .tete { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .titre {
        font: 800 condensed 18px/1.2 ${POLICE}; letter-spacing: .04em; white-space: nowrap;
        transition: color .3s;
    }
    .titre.urgent, .detail b { color: #ff453a; }
    .voyant {
        font: 800 condensed 13px/1 ${POLICE}; padding: 3px 6px; border-radius: 4px;
        background: rgba(255,255,255,.12); color: rgba(255,255,255,.35); transition: all .2s;
    }
    .voyant.actif { background: #ff453a; color: #fff; }
    .voyant.article { background: #30d158; color: #000; }
    .voyant.lecture { background: #0a84ff; color: #fff; }
    .bouton {
        display: none; box-sizing: border-box; width: 100%; margin: 6px 0 0; padding: 4px 6px;
        border: 0; border-radius: 4px; appearance: none; -webkit-appearance: none;
        pointer-events: auto; cursor: pointer; text-align: center; white-space: nowrap;
        font: 600 11px/1.3 -apple-system, system-ui, sans-serif;
        background: rgba(255,255,255,.14); color: rgba(255,255,255,.9); transition: background .2s;
    }
    .bouton:hover { background: rgba(255,255,255,.26); }
    .bouton.actif { background: #0a84ff; color: #fff; }
    .bouton.actif:hover { background: #409cff; }
    .barre {
        position: relative; height: 6px; margin-top: 5px; border-radius: 3px;
        overflow: hidden; background: rgba(255,255,255,.22);
    }
    .regard, .surcout { position: absolute; top: 0; bottom: 0; transition: width .3s, left .3s; }
    .regard { left: 0; background: #fff; }
    .surcout { background: #ff453a; }
    .detail, .videos {
        display: flex; justify-content: space-between; margin-top: 4px; white-space: nowrap;
        font: 600 11px/1.3 -apple-system, system-ui, sans-serif; color: rgba(255,255,255,.7);
    }
    .videos { margin-top: 2px; }
    .videos.plein { color: #ff453a; }
    `;
            try {
                const feuille = new CSSStyleSheet();
                feuille.replaceSync(CSS);
                racine.adoptedStyleSheets = [feuille];
            } catch (e) {
                const style = document.createElement('style');
                style.textContent = CSS;
                racine.appendChild(style);
            }
            // Construction au DOM, sans innerHTML (Trusted Types de x.com)
            const el = (classe, parent, texte, balise = 'div') => {
                const n = document.createElement(balise);
                n.className = classe;
                if (texte) n.textContent = texte;
                parent.appendChild(n);
                return n;
            };
            const panneau = el('panneau', racine);
            const tete = el('tete', panneau);
            const titre = el('titre', tete);
            const voyant = el('voyant', tete, `×${COUT_DEFILEMENT}`);
            const barre = el('barre', panneau);
            const regard = el('regard', barre), surcout = el('surcout', barre);
            const detail = el('detail', panneau);
            const total = el('', detail, '', 'span');
            const perdu = el('', detail, '', 'b');
            const videos = el('videos', panneau);
            // Le seul endroit cliquable du panneau (pointer-events: auto). Il ne
            // prend pas le focus : sinon l'espace, qui fait défiler X, le
            // rebasculerait aussitôt.
            const bouton = el('bouton', panneau, '', 'button');
            bouton.type = 'button';
            bouton.tabIndex = -1;
            bouton.addEventListener('mousedown', e => e.preventDefault());
            bouton.addEventListener('click', e => {
                e.preventDefault();
                e.stopPropagation();
                basculerLecture();
            });
            ui = {titre, voyant, regard, surcout, total, perdu, videos, bouton};
        }
        // X peut remplacer le contenu de <html> : on se replace au besoin
        if (hoteCompteur.parentNode !== html) html.appendChild(hoteCompteur);
        afficherCompteur();
        majVideos();

        // Pendant le grand TROP, le panneau reste là et dit quand la page sera
        // rendue ; la barre se vide à mesure que l'attente passe. Si cet onglet
        // montre un article ou un post en lecture, la séquence le laisse lire :
        // le voyant dit pourquoi (ARTICLE ou LECTURE).
        const trop = enCours || phaseTrop();
        // Le bouton « lecture » : seulement sur la page d'un post qui n'est pas
        // un article (celui-là fige déjà la jauge), et jamais pendant le TROP
        const post = trop ? null : postAffiche();
        const proposer = !!post && !lectureArticle();
        ui.bouton.style.display = proposer ? 'block' : 'none';
        if (proposer) {
            const lu = lectures().includes(post);
            ui.bouton.classList.toggle('actif', lu);
            ui.bouton.textContent = lu ? '▶ Recompter ce post' : '⏸ Lire ce post sans compter';
            ui.bouton.title = lu
                ? 'Ce post est en lecture : la jauge est figée tant qu\'il est affiché, et il reste lisible pendant le TROP. Cliquer pour qu\'il compte de nouveau.'
                : 'Figer la jauge tant que ce post est affiché, comme pour un article, et le garder lisible pendant le TROP. Retenu : y revenir plus tard ne comptera pas non plus.';
        }
        if (trop) {
            const article = !enCours && lectureArticle();
            const lecture = !enCours && !article && enLecture();
            ui.voyant.style.display = article || lecture ? '' : 'none';
            ui.voyant.textContent = article ? 'ARTICLE' : 'LECTURE';
            ui.voyant.classList.toggle('article', article);
            ui.voyant.classList.toggle('lecture', lecture);
            ui.voyant.classList.remove('actif');
            const reste = (lireDebut() + T_FIN * 1000 - Date.now()) / 1000;
            ui.titre.textContent = `Rendu dans ${duree(reste)}`;
            ui.titre.classList.remove('urgent');
            ui.regard.style.width = (100 * Math.max(0, Math.min(1, reste / T_FIN))) + '%';
            ui.surcout.style.width = '0%';
            ui.total.textContent = 'jauge rendue à la fin';
            ui.perdu.textContent = '';
            return;
        }
        ui.voyant.style.display = '';

        const conso = consommation();
        const s = secondesAvantTrop(conso);
        // Loin de X (fenêtre visible mais sans le focus) : le titre montre le
        // décompte avant que la jauge soit rendue
        const absence = Date.now() - num(CLE_VU);
        const rendue = !num(CLE_RECUP) && absence >= GRACE_MS && conso.regard + conso.surcout > 0;
        ui.titre.textContent = rendue ? `Rendu dans ${duree(ATTENTE_MIN * 60 - absence / 1000)}` : `${MOT} dans ${duree(s)}`;
        ui.titre.classList.toggle('urgent', !rendue && s < 60);
        // Jauge figée : le voyant passe au vert, « ARTICLE », pour un article X, au
        // bleu, « LECTURE », pour un post mis en lecture avec le bouton
        const article = Date.now() - num(CLE_ARTICLE_VU) < GRACE_MS;
        const lecture = !article && Date.now() - num(CLE_LECTURE_VU) < GRACE_MS;
        ui.voyant.textContent = article ? 'ARTICLE' : lecture ? 'LECTURE' : `×${COUT_DEFILEMENT}`;
        ui.voyant.classList.toggle('article', article);
        ui.voyant.classList.toggle('lecture', lecture);
        ui.voyant.classList.toggle('actif', !article && !lecture && Date.now() - num(CLE_DEFILE_VU) < GRACE_MS);

        const regard = Math.min(conso.regard, BUDGET_S);
        const surcout = Math.min(conso.surcout, BUDGET_S - regard);
        ui.regard.style.width = (100 * regard / BUDGET_S) + '%';
        ui.surcout.style.left = ui.regard.style.width;
        ui.surcout.style.width = (100 * surcout / BUDGET_S) + '%';
        ui.total.textContent = `${duree(Math.min(conso.regard + conso.surcout, BUDGET_S))} / ${BUDGET_MIN}:00`;
        ui.perdu.textContent = conso.surcout >= 1 ? `−${duree(conso.surcout)} en défilant` : '';
    }

    // Pour certains gestionnaires, document-start tombe avant même que <html>
    // existe : on attend alors sa création (aucune saisie possible entre-temps).
    const toutVerifier = () => { avancer(); verifier(); majCompteur(); };
    if (document.documentElement) toutVerifier();
    else new MutationObserver((_, o) => {
        if (!document.documentElement) return;
        o.disconnect();
        toutVerifier();
    }).observe(document, {childList: true});
    addEventListener('storage', e => {
        if (e.key === CLE) verifier();
        if (e.key === CLE || e.key === CLE_BASE || e.key === CLE_SURCOUT || e.key === CLE_RECUP
            || e.key === CLE_LECTURES) majCompteur();
        if (e.key === CLE_VIDEOS) majVideos();
    });
    document.addEventListener('visibilitychange', toutVerifier);
    // Changer de bureau (Space) ou d'appli ne change pas la visibilité mais fait
    // perdre/reprendre le focus : on recalcule aussitôt pour que la jauge se mette
    // à se remplir (ou à s'arrêter) sans attendre le tic suivant.
    addEventListener('blur', toutVerifier);
    addEventListener('focus', toutVerifier);
    setInterval(toutVerifier, 1000);

    // --- Téléchargement des vidéos ---------------------------------------------------
    // Un bouton en haut à droite de chaque vidéo (et GIF) des posts : un clic
    // enregistre le MP4 complet dans la meilleure qualité, nommé
    // compte_numéro-du-post.mp4, dans le sous-dossier DOSSIER_VIDEOS des
    // téléchargements. Au plus VIDEOS_MAX par jauge (CLE_VIDEOS).
    // L'enregistrement passe par GM_download, hors de la page : un téléchargement
    // lancé avant le TROP va jusqu'au bout, le verrouillage n'y touche pas. Le
    // panneau ne suit pas les téléchargements, le navigateur s'en charge.
    //
    // D'où viennent les fichiers : la vidéo affichée par X est découpée en
    // morceaux (HLS, src « blob: »), inutilisable telle quelle. Mais X publie,
    // pour chaque post, la liste de ses MP4 complets dans toutes les qualités :
    // c'est le service des tweets intégrés (cdn.syndication.twimg.com), public,
    // connecté ou non. x.com n'a pas le droit de le lire (CORS, CSP) : on passe
    // par GM_xmlhttpRequest, d'où les @connect. Le MP4 est sur video.twimg.com.
    const API_POSTS = 'https://cdn.syndication.twimg.com/tweet-result';
    // Le sous-dossier exige l'option de Violentmonkey « Use browser download
    // API » (tableau de bord, Réglages) : c'est alors le navigateur qui télécharge,
    // dans sa barre de téléchargements. Sans elle, Violentmonkey récupère le
    // fichier puis l'enregistre lui-même, à la racine des téléchargements, le
    // « / » remplacé par le navigateur.
    const DOSSIER_VIDEOS = 'x.com';
    const TAG = '[TROP vidéos]';
    const VERSION = typeof GM_info === 'object' && GM_info.script ? GM_info.script.version : '?';

    // Ligne « ⬇ 3 / 8 vidéos » du panneau, dès la première vidéo ; masquée
    // pendant le TROP
    function majVideos() {
        if (!ui) return;
        const n = Math.min(num(CLE_VIDEOS), VIDEOS_MAX);
        ui.videos.style.display = n && !enCours ? '' : 'none';
        ui.videos.textContent = `⬇ ${n} / ${VIDEOS_MAX} vidéos`;
        ui.videos.classList.toggle('plein', n >= VIDEOS_MAX);
    }

    // Une vidéo de plus au compteur, si le quota le permet ; rendue en cas d'échec
    function reserverVideo() {
        const n = num(CLE_VIDEOS);
        if (n >= VIDEOS_MAX) return false;
        ecrire(CLE_VIDEOS, String(n + 1));
        majVideos();
        return true;
    }
    const rendreVideo = () => { ecrire(CLE_VIDEOS, String(Math.max(0, num(CLE_VIDEOS) - 1))); majVideos(); };

    // Jeton attendu par le service, calculé comme le fait le widget officiel
    const jetonPost = id => ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, '');

    const requete = (url, type, surProgres) => new Promise((ok, ko) => {
        GM_xmlhttpRequest({
            url, method: 'GET', responseType: type,
            onprogress: surProgres,
            onload: r => (r.status >= 200 && r.status < 300) ? ok(r.response) : ko(new Error('HTTP ' + r.status)),
            onerror: () => ko(new Error('réseau')),
            ontimeout: () => ko(new Error('délai dépassé')),
        });
    });

    const enregistrer = (url, nom, surProgres) => new Promise((ok, ko) => {
        let taille = 0;
        GM_download({
            url, name: `${DOSSIER_VIDEOS}/${nom}`,
            onprogress: ev => {
                if (!ev.lengthComputable || !ev.total) return;
                taille = ev.total;
                surProgres(ev.loaded / ev.total);
            },
            onload: r => ok((r && (r.total > 0 ? r.total : r.loaded)) || taille),
            onerror: e => ko(new Error((e && e.error) || 'réseau')),
            onabort: () => ko(new Error('téléchargement interrompu')),
            ontimeout: () => ko(new Error('délai dépassé')),
        });
    });

    // Un appel par post, gardé en mémoire le temps de la page
    const cachePosts = new Map();
    function lirePost(id) {
        if (!cachePosts.has(id)) {
            const p = requete(`${API_POSTS}?id=${id}&token=${jetonPost(id)}&lang=fr`, 'json')
                .then(d => typeof d === 'string' ? JSON.parse(d) : d);
            p.catch(() => cachePosts.delete(id));   // un échec pourra être retenté
            cachePosts.set(id, p);
        }
        return cachePosts.get(id);
    }

    // Relier une <video> de la page à ses MP4 : l'image d'attente (poster) de la
    // vidéo et la vignette du média portent la même clé —
    // …/amplify_video_thumb/<id>/img/<CLÉ>.jpg, …/media/<CLÉ>.jpg,
    // …/tweet_video_thumb/<CLÉ>.jpg (GIF).
    const cleImage = url => {
        try { return new URL(url, location.href).pathname.split('/').pop().replace(/\.\w+$/, ''); }
        catch (e) { return ''; }
    };

    function videosDuPost(d) {
        const liste = [];
        const ajouter = (post, cite) => {
            if (!post) return;
            const medias = post.mediaDetails || post.extended_entities?.media || [];
            for (const m of medias) {
                const mp4 = (m.video_info?.variants || []).filter(v => v.content_type === 'video/mp4');
                if (!mp4.length) continue;
                mp4.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));   // meilleure qualité d'abord
                liste.push({
                    cle: cleImage(m.media_url_https),
                    url: mp4[0].url,
                    compte: post.user?.screen_name || post.core?.user_results?.result?.legacy?.screen_name || 'x',
                    idPost: post.id_str,
                    cite,
                });
            }
        };
        ajouter(d, false);
        ajouter(d.quoted_tweet || d.quoted_status, true);
        return liste;
    }

    // Connecté, x.com a déjà les MP4 en main : l'objet du post est dans les
    // propriétés React de l'<article> (memoizedProps.tweet), avec
    // extended_entities.media[].video_info. On le lit en priorité : rien à
    // demander à personne. Firefox cache ces propriétés au script derrière une
    // « Xray » : wrappedJSObject les rend visibles. Mais les tableaux de la page
    // refusent ensuite nos fonctions (filter, sort → « Permission denied to
    // access object ») : on recopie les parties utiles chez nous, par le
    // JSON.stringify de la page (qui n'appelle aucune de nos fonctions).
    function postDeLaPage(el) {
        const brut = el.wrappedJSObject || el;
        const J = (window.wrappedJSObject || window).JSON;
        const copie = o => { try { return o == null ? o : JSON.parse(J.stringify(o)); } catch (e) { return null; } };
        const extraire = (t, cite) => t && t.id_str ? {
            id_str: String(t.id_str),
            user: {screen_name: String(t.user?.screen_name || t.core?.user_results?.result?.legacy?.screen_name || '')},
            extended_entities: copie(t.extended_entities),
            mediaDetails: copie(t.mediaDetails),
            quoted_status: cite ? null : extraire(t.quoted_tweet || t.quoted_status, true),
        } : null;
        const k = Object.keys(brut).find(k => k.startsWith('__reactFiber'));
        let f = k && brut[k];
        for (let d = 0; f && d < 80; d++, f = f.return) {
            const t = f.memoizedProps && f.memoizedProps.tweet;
            if (t && t.id_str) return extraire(t, false);
        }
        return null;
    }

    // Nouvelle appli de X (« x-web », fin décembre 2026) : la prop `tweet` n'est
    // plus qu'une référence ({__id}) vers un magasin de données Relay, et la
    // <video> n'a plus de fibre React, son parent si. On remonte donc depuis la
    // vidéo : les premières props `media` et `tweet` disent quel média de quel
    // post, puis un contexte tout en haut (~300 niveaux) porte l'environnement
    // Relay, où l'on suit les liens : post → médias → video_info → variants.
    // Firefox : mêmes précautions que ci-dessus, on ne passe à la page que des
    // textes, et ses tableaux se lisent case par case.
    function fibreDe(el) {
        for (let i = 0; el && i < 10; i++, el = el.parentElement) {
            const brut = el.wrappedJSObject || el;
            const k = Object.keys(brut).find(k => k.startsWith('__reactFiber'));
            if (k) return brut[k];
        }
        return null;
    }
    function videosDuMagasin(video, article, journal) {
        const estEnv = o => !!o && typeof o === 'object' && typeof o.getStore === 'function';
        let idMedia = '', idTweet = '', direct = false, env = null, niveaux = 0;
        // Numéro du fichier : …/amplify_video/<n>/…, …/ext_tw_video_thumb/<n>/…
        const numero = url => (String(url || '').match(/\/(?:amplify_video|ext_tw_video|tweet_video)(?:_thumb)?\/(\d+)\//) || [])[1] || '';
        let idFichier = numero(video.poster);
        for (let f = fibreDe(video); f && !env && niveaux < 2000; niveaux++, f = f.return) {
            try {   // une propriété de la page peut refuser d'être lue
                const p = f.memoizedProps;
                if (!p || typeof p !== 'object') continue;
                if (!idMedia && p.media && p.media.__id) idMedia = String(p.media.__id);
                if (!idTweet && p.broadcast) direct = true;
                if (!idFichier && p.content && p.content.mediaAssetUrl) idFichier = numero(p.content.mediaAssetUrl);
                if (!idTweet && p.tweet && p.tweet.__id) idTweet = String(p.tweet.__id);
                const v = p.value;
                env = [p.environment, v, v && typeof v === 'object' ? v.environment : null].find(estEnv) || null;
            } catch (e) { /* niveau suivant */ }
        }
        // Pour l'infobulle, si rien n'est trouvé
        journal.push(`page ${niveaux}`, idTweet ? 'post oui' : 'post non', idMedia ? 'média oui' : 'média non',
            idFichier ? 'numéro oui' : 'numéro non', env ? 'magasin oui' : 'magasin non');
        // Un direct, ou sa rediffusion, n'existe qu'en morceaux (HLS)
        if (direct) throw Object.assign(new Error('diffusion en direct, X n\'en donne pas de MP4'), {final: true});
        if (!env) return [];
        const source = env.getStore().getSource();
        const suivre = (o, champ) => o && o[champ] && o[champ].__ref ? source.get(String(o[champ].__ref)) : null;
        const suivreTous = (o, champ) => {
            const refs = o && champ && o[champ] && o[champ].__refs, liste = [];
            for (let i = 0; refs && i < refs.length; i++) {
                const fiche = refs[i] && source.get(String(refs[i]));
                if (fiche) liste.push(fiche);
            }
            return liste;
        };
        const liste = [];
        const post = idTweet ? source.get(idTweet) : null;
        const auteur = suivre(suivre(suivre(post, 'core'), 'user_results'), 'result');
        const compte = String(suivre(auteur, 'core')?.screen_name || suivre(auteur, 'legacy')?.screen_name || 'x');
        const champ = post && Object.keys(post).find(k => k.startsWith('media_entities'));   // « media_entities2 »
        for (const m of suivreTous(post, champ)) {
            const mp4 = suivreTous(suivre(m, 'video_info'), 'variants')
                .filter(v => v.content_type === 'video/mp4')
                .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));   // meilleure qualité d'abord
            if (!mp4.length) continue;
            liste.push({
                cle: cleImage(String(m.media_url_https)),
                url: String(mp4[0].url),
                compte,
                idPost: String(post.rest_id),
                cite: false,
                exacte: !!idMedia && String(m.__id) === idMedia,   // celle que l'on a cliquée
            });
        }
        journal.push(`vidéos du post ${liste.length}`);
        const cle = cleImage(video.poster || '');
        if (!idFichier || liste.some(v => v.exacte || v.cle === cle)) return liste;
        // Pas dans les médias du post (publicité, carte…) : on cherche les MP4 de
        // ce numéro dans tout le magasin, et l'on garde la plus grande image.
        const motif = new RegExp(`https:\\\\?/\\\\?/video\\.twimg\\.com[^"\\s]*?/${idFichier}[^"\\s]*?\\.mp4`, 'g');
        const surface = u => { const m = u.match(/\/(\d+)x(\d+)\//); return m ? m[1] * m[2] : 0; };
        let mieux = '';
        const ids = source.getRecordIDs();
        for (let i = 0; i < ids.length; i++) {
            const fiche = source.get(String(ids[i]));
            if (!fiche) continue;
            for (const k of Object.keys(fiche)) {
                let x; try { x = fiche[k]; } catch (e) { continue; }
                if (typeof x !== 'string' || !x.includes(idFichier)) continue;
                for (const brute of x.match(motif) || []) {
                    const u = brute.replace(/\\/g, '');
                    if (!mieux || surface(u) > surface(mieux)) mieux = u;
                }
            }
        }
        journal.push(mieux ? 'recherche oui' : 'recherche non');
        if (!mieux) return liste;
        const idPost = post ? String(post.rest_id) : idDuPost(article) || idFichier;
        return [{cle, url: mieux, compte, idPost, cite: false, exacte: true}];
    }

    // Vidéos déjà enregistrées. Une vidéo se reconnaît à la clé de son image
    // d'attente (la même dans le fil, sur la page du post ou en citation), à
    // défaut au numéro du post.
    const telechargees = () => {
        try { return JSON.parse(lire(CLE_TELECHARGEES)) || []; } catch (e) { return []; }
    };
    const cleVideo = (video, article) =>
        video.poster ? cleImage(video.poster) : 'post:' + idDuPost(article);
    function retenirVideo(cle) {
        const cles = telechargees().filter(c => c !== cle);
        cles.push(cle);
        ecrire(CLE_TELECHARGEES, JSON.stringify(cles.slice(-TELECHARGEES_MAX)));
    }
    const fichiers = new Map();   // clé → « x.com/nom.mp4 (12 Mo) », le temps de la page

    // Numéro du post qui contient la vidéo : le lien permanent de l'<article>
    // (celui qui porte l'heure), sinon le premier lien /compte/status/<id>.
    function idDuPost(article) {
        const liens = [...article.querySelectorAll('a[href*="/status/"]')]
            .map(a => ({a, m: (a.getAttribute('href') || '').match(/^\/[^/]+\/status\/(\d+)\/?$/)}))
            .filter(x => x.m);
        const permalien = liens.find(x => x.a.querySelector('time')) || liens[0];
        if (permalien) return permalien.m[1];
        const ici = location.pathname.match(/\/status\/(\d+)/);
        return ici ? ici[1] : null;
    }

    const FOND_REPOS = 'rgba(15,20,25,.75)', FOND_ACTIF = 'rgba(29,155,240,.9)';
    const FOND_GRIS = 'rgba(83,100,113,.9)';
    const FOND_FAIT = 'rgba(0,186,124,.9)', FOND_FAIT_SURVOL = 'rgb(0,150,100)';
    const ICONE = 'M12 3v11.17l-4.59-4.58L6 11l6 6 6-6-1.41-1.41L13 14.17V3h-2zM5 19h14v2H5z';
    const COCHE = 'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z';
    function creerBouton(video, article) {
        const b = document.createElement('button');
        b.type = 'button';
        b.title = 'Télécharger la vidéo';
        b.setAttribute('aria-label', 'Télécharger la vidéo');
        Object.assign(b.style, {
            position: 'absolute', top: '8px', right: '8px', zIndex: '5',
            minWidth: '34px', height: '34px', padding: '0 8px', border: '0', borderRadius: '17px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px',
            background: FOND_REPOS, color: '#fff', cursor: 'pointer',
            font: '700 12px/1 -apple-system, system-ui, sans-serif', fontVariantNumeric: 'tabular-nums',
            backdropFilter: 'blur(4px)', transition: 'background .15s',
        });
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('width', '18'); svg.setAttribute('height', '18');
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', ICONE); p.setAttribute('fill', 'currentColor');
        svg.appendChild(p);
        // Vide au repos : masqué, sinon l'écart du flex décale la flèche vers la gauche.
        const texte = document.createElement('span');
        texte.style.display = 'none';
        b.append(svg, texte);
        // Hors téléchargement : flèche sur fond sombre, ou coche verte si la vidéo
        // est déjà enregistrée (un clic la télécharge à nouveau). Au survol : bleu
        // (vert foncé pour la coche) s'il en reste, gris une fois le quota atteint ;
        // l'infobulle dit combien.
        let survol = false;
        const habiller = () => {
            if (b.dataset.etat) return;
            const cle = cleVideo(video, article);
            const fait = telechargees().includes(cle);
            const reste = VIDEOS_MAX - num(CLE_VIDEOS);
            const icone = fait ? COCHE : ICONE;
            if (p.getAttribute('d') !== icone) p.setAttribute('d', icone);
            b.style.background = survol && reste <= 0 ? FOND_GRIS
                : fait ? (survol ? FOND_FAIT_SURVOL : FOND_FAIT)
                : survol ? FOND_ACTIF : FOND_REPOS;
            b.style.cursor = reste > 0 ? 'pointer' : 'not-allowed';
            const action = fait ? 'Télécharger à nouveau' : 'Télécharger la vidéo';
            b.setAttribute('aria-label', fait ? 'Déjà téléchargée : télécharger à nouveau' : action);
            b.title = (fait ? `Déjà téléchargée${fichiers.has(cle) ? ' : ' + fichiers.get(cle) : ''}\n` : '')
                + (reste > 0 ? `${action} (encore ${reste} sur ${VIDEOS_MAX})` : texteQuota())
                + (b.dataset.echec ? `\nDernier échec : ${b.dataset.echec}` : '');
        };
        b.addEventListener('mouseenter', () => { survol = true; habiller(); });
        b.addEventListener('mouseleave', () => { survol = false; habiller(); });
        habiller();
        return {b, texte, icone: p, habiller};
    }
    const texteQuota = () =>
        `Déjà ${VIDEOS_MAX} vidéos téléchargées : le compteur revient à zéro avec la jauge de ${BUDGET_MIN} minutes`;

    const tailleMo = o => (o / 1048576).toFixed(o < 10485760 ? 1 : 0).replace('.', ',') + ' Mo';

    async function telecharger(video, article, bouton) {
        if (bouton.b.dataset.etat === 'cours' || enCours) return;
        const etat = (e, texte, fond, titre) => {
            bouton.b.dataset.etat = e; bouton.texte.textContent = texte;
            bouton.icone.setAttribute('d', ICONE);
            bouton.texte.style.display = texte ? '' : 'none';
            bouton.b.style.background = fond; if (titre) bouton.b.title = titre;
        };
        const repos = () => {
            delete bouton.b.dataset.etat;
            bouton.texte.textContent = ''; bouton.texte.style.display = 'none';
            bouton.habiller();
        };
        if (!reserverVideo()) {
            etat('quota', `${VIDEOS_MAX}/${VIDEOS_MAX}`, FOND_GRIS, texteQuota());
            setTimeout(repos, 2500);
            return;
        }
        etat('cours', '…', FOND_ACTIF);
        const cleFaite = cleVideo(video, article);   // X peut changer la vidéo entre-temps
        const journal = [];   // où la recherche s'est arrêtée, pour l'infobulle
        try {
            const id = idDuPost(article);   // absent de certains articles : la page suffit alors
            // D'abord la page elle-même (ancienne appli de X, puis nouvelle), enfin
            // le service public des tweets intégrés, que X refuse désormais (403).
            const dePage = postDeLaPage(video) || postDeLaPage(article);
            let videos = dePage ? videosDuPost(dePage) : [];
            if (!videos.length) {
                try { videos = videosDuMagasin(video, article, journal); }
                catch (e) {
                    if (e.final) throw e;
                    console.warn(TAG, 'données de la page illisibles', e);
                    journal.push('erreur : ' + e.message);
                }
            }
            // GIF : son MP4 porte la même clé que l'image d'attente,
            // …/tweet_video_thumb/<CLÉ> → video.twimg.com/tweet_video/<CLÉ>.mp4
            const gif = (video.poster || '').match(/\/tweet_video_thumb\/([\w-]+)/);
            if (!videos.length && gif) {
                const auteur = h => (h.match(new RegExp(`^/([^/]+)/status/${id}(?:/|$)`)) || [])[1];
                const compte = [...article.querySelectorAll('a[href*="/status/"]')]
                    .map(l => auteur(l.getAttribute('href') || '')).find(Boolean)
                    || auteur(location.pathname) || 'x';
                videos = [{cle: gif[1], url: `https://video.twimg.com/tweet_video/${gif[1]}.mp4`, compte, idPost: id, cite: false}];
            }
            if (!videos.length) {
                if (!id) throw new Error('numéro du post introuvable');
                videos = videosDuPost(await lirePost(id));
            }
            if (!videos.length) throw new Error('aucune vidéo dans les données du post');
            const cle = cleImage(video.poster || '');
            const cible = videos.find(v => v.exacte) || videos.find(v => cle && v.cle === cle) || (videos.length === 1 ? videos[0] : null);
            if (!cible) throw new Error('vidéo non reconnue parmi ' + videos.length);
            const memes = videos.filter(v => v.idPost === cible.idPost);
            const rang = memes.length > 1 ? '_' + (memes.indexOf(cible) + 1) : '';
            const nom = `${cible.compte}_${cible.idPost}${rang}.mp4`;

            const taille = await enregistrer(cible.url, nom,
                f => etat('cours', Math.floor(100 * f) + ' %', FOND_ACTIF));
            delete bouton.b.dataset.echec;
            retenirVideo(cleFaite);
            fichiers.set(cleFaite, `${DOSSIER_VIDEOS}/${nom}` + (taille ? ` (${tailleMo(taille)})` : ''));
            repos();   // la coche verte reste
        } catch (e) {
            const raison = e.message + (e.final ? '' : ` [TROP ${VERSION} ; ${journal.join(', ') || 'page non lue'}]`);
            console.warn(TAG, raison, e);
            rendreVideo();   // un échec ne compte pas
            bouton.b.dataset.echec = raison;   // reste dans l'infobulle au survol
            etat('erreur', '!', 'rgba(244,33,46,.9)', 'Échec : ' + raison + ' (cliquer pour réessayer)');
            setTimeout(() => { delete bouton.b.dataset.etat; }, 100);
        }
    }

    // Le bouton se pose sur le conteneur de la vidéo : le premier ancêtre qui a
    // à peu près sa taille. Il porte position: relative au besoin.
    function conteneurDe(video) {
        const rv = video.getBoundingClientRect();
        let el = video.parentElement, choix = el;
        for (let i = 0; el && i < 8; i++, el = el.parentElement) {
            if (el.tagName === 'ARTICLE') break;
            const r = el.getBoundingClientRect();
            if (Math.abs(r.width - rv.width) > 4 || Math.abs(r.height - rv.height) > 60) break;
            choix = el;
        }
        return choix;
    }

    // X redessine souvent ses lecteurs : on garde le bouton de chaque vidéo et on
    // le repose s'il a été retiré de la page.
    const boutons = new WeakMap();
    function equiper(video) {
        const pose = boutons.get(video);
        if (pose?.b.isConnected) {
            // Rouge « ! » : on n'y touche pas, seul le survol l'efface
            if (!pose.b.dataset.echec) pose.habiller();
            return;
        }
        const article = video.closest('article');
        if (!article) return;
        if (!video.getBoundingClientRect().width) return;   // pas encore affichée : on repassera
        const boite = conteneurDe(video);
        if (getComputedStyle(boite).position === 'static') boite.style.position = 'relative';
        const bouton = creerBouton(video, article);
        // Sur le bouton lui-même (pas en capture sur la page) : le clic ne doit ni
        // ouvrir le post, ni mettre la vidéo en pause, ni passer en plein écran.
        for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'dblclick', 'touchstart']) {
            bouton.b.addEventListener(t, e => e.stopPropagation());
        }
        bouton.b.addEventListener('click', e => {
            e.preventDefault(); e.stopPropagation();
            telecharger(video, article, bouton);
        });
        boite.appendChild(bouton.b);
        boutons.set(video, bouton);
    }

    // À document-start, <body> n'existe pas encore : on attend qu'il soit là.
    function lancerVideos() {
        let prevu = false;
        const parcourir = () => {
            prevu = false;
            document.querySelectorAll('article video').forEach(equiper);
        };
        new MutationObserver(() => {
            if (!prevu) { prevu = true; setTimeout(parcourir, 300); }
        }).observe(document.body, {childList: true, subtree: true});
        // Vidéo enregistrée depuis un autre onglet : sa coche apparaît ici aussi
        window.addEventListener('storage', e => { if (e.key === CLE_TELECHARGEES) parcourir(); });
        parcourir();
    }
    // Seulement sur X : ailleurs (si l'on ajoute des @match), pas de bouton.
    if (/(^|\.)(x|twitter)\.com$/.test(location.hostname)) {
        if (document.body) lancerVideos();
        else document.addEventListener('DOMContentLoaded', lancerVideos, {once: true});
    }

    function rituel(html, debut, surFin) {

        // --- 1. Verrouillage ----------------------------------------------------
        // Écouteurs posés dès document-start, en capture sur window : ils passent
        // avant ceux du site (raccourcis j/k de X, etc.) et avant le navigateur
        // (défilement, espace, F5…). Ce que le navigateur garde pour lui (⌘W, ⌘T,
        // ⌘L) reste hors de portée d'une page, et c'est tant mieux.
        const EVENEMENTS = [
            'keydown', 'keyup', 'keypress', 'beforeinput', 'wheel', 'mousewheel',
            'touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup',
            'mousedown', 'mouseup', 'click', 'dblclick', 'auxclick', 'contextmenu',
            'dragstart', 'selectstart', 'gesturestart',
        ];
        const bloquer = e => {
            if (e.cancelable) e.preventDefault();
            e.stopImmediatePropagation();
        };
        const OPTIONS = {capture: true, passive: false};
        EVENEMENTS.forEach(t => window.addEventListener(t, bloquer, OPTIONS));

        // X lance ses vidéos tout seul : on les remet en pause pendant la séquence.
        // Le listener « play » rattrape toute lecture qui DÉMARRE ; mais une vidéo
        // déjà en cours au déclenchement ne refire pas « play », donc son son
        // continuerait derrière le noir : on met en pause tout de suite ce qui joue.
        const pasDeLecture = e => { if (e.target instanceof HTMLMediaElement) e.target.pause(); };
        document.addEventListener('play', pasDeLecture, true);
        document.querySelectorAll('video, audio').forEach(m => { try { m.pause(); } catch (e) { /* lecture protégée */ } });

        const debordementAvant = html.style.getPropertyValue('overflow');
        const prioriteAvant = html.style.getPropertyPriority('overflow');
        html.style.setProperty('overflow', 'hidden', 'important');

        // <body> n'existe pas encore à document-start : on le rend inerte dès qu'il
        // apparaît (plus de focus, plus de saisie, même au clavier).
        let corpsInerte = null;
        const rendreInerte = () => {
            if (corpsInerte || !document.body) return;
            corpsInerte = document.body;
            corpsInerte.inert = true;
            if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        };
        rendreInerte();
        const guetteur = new MutationObserver(rendreInerte);
        if (!corpsInerte) guetteur.observe(html, {childList: true});

        // --- 2. Scène -----------------------------------------------------------
        // Un élément à nous, enfant de <html> (hors du <body> que gère React), avec
        // un shadow root fermé : ni les styles de X, ni ceux de l'extension Minimal
        // Twitter ne peuvent l'atteindre. Placé dans le top layer (popover) : il
        // passe au-dessus de tout, quel que soit le z-index des autres.
        const hote = document.createElement('trop-noe');
        const styleHote = {
            all: 'initial', position: 'fixed', inset: '0', margin: '0', padding: '0',
            border: '0', width: '100vw', height: '100vh', 'max-width': 'none',
            'max-height': 'none', overflow: 'hidden', background: '#000',
            'z-index': '2147483647', display: 'block', opacity: '1',
            'pointer-events': 'auto', 'user-select': 'none', cursor: 'none',
        };
        for (const [p, v] of Object.entries(styleHote)) hote.style.setProperty(p, v, 'important');
        html.appendChild(hote);
        try { hote.popover = 'manual'; hote.showPopover(); } catch (e) { /* le z-index suffira */ }
        remonterCompteur();   // le panneau reste visible par-dessus la scène

        const racine = hote.attachShadow({mode: 'closed'});
        const CSS = `
    .scene {
        position: absolute; inset: 0; overflow: hidden; background: #000;
        display: flex; align-items: center; justify-content: center;
        perspective: 1400px;
    }
    .mot {
        position: absolute; display: flex; white-space: nowrap;
        font-family: ${POLICE}; font-weight: 800; font-stretch: condensed;
        font-size: 100px; line-height: 1; color: #fff;
        -webkit-font-smoothing: antialiased; will-change: transform;
    }
    .echo { color: transparent; -webkit-text-stroke: 2px rgba(255,255,255,.9); filter: blur(3px); }
    .lettre { position: relative; display: block; padding: .06em .012em; will-change: transform; }
    .eclat {
        position: absolute; left: 0; top: 0; width: 100%; height: 100%;
        box-sizing: border-box; padding: inherit; color: #fff; will-change: transform;
    }
    svg { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; }
    `;
        // Feuille construite plutôt que <style> : l'API CSSOM échappe à la CSP style-src
        try {
            const feuille = new CSSStyleSheet();
            feuille.replaceSync(CSS);
            racine.adoptedStyleSheets = [feuille];
        } catch (e) {
            const style = document.createElement('style');
            style.textContent = CSS;
            racine.appendChild(style);
        }

        // Construction au DOM, sans innerHTML (x.com impose les Trusted Types)
        const el = (balise, classe, parent) => {
            const n = document.createElement(balise);
            if (classe) n.className = classe;
            if (parent) parent.appendChild(n);
            return n;
        };
        const scene = el('div', 'scene', racine);
        const echo = el('div', 'mot echo', scene);
        const mot = el('div', 'mot', scene);
        const lettres = [...MOT].map(c => {
            el('span', 'lettre', echo).textContent = c;
            const l = el('span', 'lettre', mot);
            l.textContent = c;
            return {el: l, c};
        });
        echo.style.opacity = '0';

        // --- 3. Mise à l'échelle ---------------------------------------------------
        let taille = 100;
        function ajuster() {
            mot.style.fontSize = echo.style.fontSize = '100px';
            const l = mot.offsetWidth, h = mot.offsetHeight;
            if (!l || !h) return;
            taille = Math.min(100 * innerWidth * LARGEUR / l, 100 * innerHeight * 0.9 / h);
            mot.style.fontSize = echo.style.fontSize = taille + 'px';
        }
        const surRedimension = () => { if (!fissuresPosees) ajuster(); };
        addEventListener('resize', surRedimension);

        // --- 4. Battements ----------------------------------------------------------
        // Un battement = « poum » puis « pa » plus faible, attaque sèche, retombée
        // exponentielle. Le rythme accélère de BPM_DEBUT à BPM_FIN.
        const battements = [];
        for (let t = T_ENTREE; t < T_COEUR;) {
            const bpm = BPM_DEBUT + (BPM_FIN - BPM_DEBUT) * (t - T_ENTREE) / (T_COEUR - T_ENTREE);
            const periode = 60 / bpm;
            battements.push({t, force: 1}, {t: t + Math.max(0.16, 0.26 * periode), force: 0.55});
            t += periode;
        }
        const enveloppe = dt => dt < 0 ? 0 : dt < 0.04 ? dt / 0.04 : Math.exp(-(dt - 0.04) / 0.13);
        const pouls = t => battements.reduce((s, b) => s + b.force * enveloppe(t - b.t), 0);
        const dernierPoum = t => {
            let d = -1;
            for (const b of battements) if (b.force === 1 && b.t <= t) d = b.t;
            return d;
        };

        const hasard = (a, b) => a + Math.random() * (b - a);
        // Hasard reproductible pour les fissures et les éclats : tiré d'une graine
        // faite de l'heure de début de la séquence (commune à tous les onglets) et
        // du rang de la lettre. Chaque onglet, chaque rechargement, brise donc la
        // lettre exactement de la même façon (mise à l'échelle de sa taille).
        const hasardGraine = graine => {
            let a = (graine >>> 0) || 1;
            return (x, y) => {   // mulberry32
                a = (a + 0x6D2B79F5) >>> 0;
                let t = a;
                t = Math.imul(t ^ (t >>> 15), t | 1);
                t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
                return x + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (y - x);
            };
        };
        const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
        const sortieDos = u => { const s = 2.2; u -= 1; return u * u * ((s + 1) * u + s) + 1; };

        // Le tremblement n'est retiré qu'à 24 images/s : saccadé comme une caméra épaule
        let imageTremble = -1, secousseMot = {x: 0, y: 0, r: 0};
        const secousse = lettres.map(() => ({x: 0, y: 0}));

        // --- 5. Fissures et éclats ------------------------------------------------
        // Chaque lettre éclate depuis un point d'impact : des rayons partent du point,
        // deux anneaux les recoupent, chaque case devient un éclat. Les points sont
        // partagés entre cases voisines, les éclats s'emboîtent donc au pixel près.
        // Un éclat est une copie de la lettre découpée par un clip-path ; les fissures
        // sont tracées en noir par-dessus (invisibles sur le fond noir, visibles sur
        // le blanc des lettres seulement).
        const SVG = 'http://www.w3.org/2000/svg';
        let fissuresPosees = false;

        function briser(lettre, rang) {
            const hasard = hasardGraine(Math.imul((debut % 2147483647) ^ 0x5bd1e995, rang + 1) + rang);
            const w = lettre.el.offsetWidth, h = lettre.el.offsetHeight;
            const D = Math.hypot(w, h);
            const P = {x: w * hasard(0.3, 0.7), y: h * hasard(0.3, 0.65)};
            const n = Math.floor(hasard(7, 10));
            const pas = 2 * Math.PI / n, depart = hasard(0, pas);
            const angles = Array.from({length: n}, (_, i) => depart + i * pas + hasard(-0.25, 0.25) * pas);
            const rayons = [0, D * hasard(0.16, 0.26), D * hasard(0.42, 0.58), D * 1.6];
            const pt = (a, r) => ({x: P.x + r * Math.cos(a), y: P.y + r * Math.sin(a)});

            // Q[i][k] : croisement du rayon i et de l'anneau k
            const Q = angles.map(a => rayons.map((r, k) =>
                k === 0 ? {...P} : pt(a + hasard(-0.04, 0.04), r * (k === 3 ? 1 : hasard(0.85, 1.15)))));
            // B[i][k] : cassure au milieu du segment de rayon Q[i][k] → Q[i][k+1]
            const B = Q.map(q => [0, 1, 2].map(k => {
                const a = q[k], b = q[k + 1];
                const dx = b.x - a.x, dy = b.y - a.y, lg = Math.hypot(dx, dy) || 1;
                const d = hasard(-0.08, 0.08) * lg, m = hasard(0.35, 0.65);
                return {x: a.x + dx * m - dy / lg * d, y: a.y + dy * m + dx / lg * d};
            }));
            // A[i][k] : points intermédiaires de l'arc k entre les rayons i et i+1
            const A = angles.map((a, i) => rayons.map((r, k) => {
                if (k === 0 || k === 3) return [];
                let a2 = angles[(i + 1) % n];
                if (a2 < a) a2 += 2 * Math.PI;
                return [1 / 3, 2 / 3].map(f => pt(a + (a2 - a) * f, r * hasard(0.88, 1.12)));
            }));

            const eclats = [];
            for (let i = 0; i < n; i++) {
                const j = (i + 1) % n;
                for (let k = 0; k < 3; k++) {
                    const poly = [Q[i][k], ...A[i][k], Q[j][k], B[j][k], Q[j][k + 1],
                                  ...[...A[i][k + 1]].reverse(), Q[i][k + 1], B[i][k]];
                    const e = el('span', 'eclat', lettre.el);
                    e.textContent = lettre.c;
                    e.style.clipPath = 'polygon(' + poly.map(p => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(',') + ')';
                    const cx = poly.reduce((s, p) => s + p.x, 0) / poly.length;
                    const cy = poly.reduce((s, p) => s + p.y, 0) / poly.length;
                    e.style.transformOrigin = `${cx}px ${cy}px`;
                    const dx = cx - P.x, dy = cy - P.y, lg = Math.hypot(dx, dy) || 1;
                    eclats.push({
                        el: e, ux: dx / lg, uy: dy / lg, cx, cy,
                        ecart: hasard(1, 2.5) * (k + 1) / 2,
                        retard: hasard(0, 0.35) + (1 - cy / h) * 0.25,
                        vx: dx / lg * hasard(40, 160) + hasard(-40, 40),
                        vy: -hasard(40, 260),
                        vz: hasard(-1, 1),
                        rz: hasard(-320, 320), rx: hasard(-220, 220),
                    });
                }
            }
            // La lettre entière reste dessous jusqu'à la chute : elle masque les
            // joints des éclats, qui sinon dessineraient d'avance toutes les fissures

            // Les fissures, en noir, apparaissent une à une pendant ~3 minutes : le
            // choc ouvre les premières depuis le point d'impact, puis chaque rayon
            // s'allonge par tronçons et les anneaux se referment, de plus en plus
            // vite. Chaque nouvelle fissure secoue la lettre. Tout est calé sur
            // l'horloge t (et non sur des animations à délai) : un onglet qui
            // rejoint la séquence en cours voit la lettre au même stade.
            const svg = document.createElementNS(SVG, 'svg');
            svg.setAttribute('width', w);
            svg.setAttribute('height', h);
            const trait = Math.max(2, taille * 0.012);
            const segments = [];
            const tracer = (pts, rang) => {
                const p = document.createElementNS(SVG, 'polyline');
                p.setAttribute('points', pts.map(q => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' '));
                p.setAttribute('fill', 'none');
                p.setAttribute('stroke', '#000');
                p.setAttribute('stroke-width', trait);
                p.setAttribute('stroke-linejoin', 'bevel');
                p.setAttribute('pathLength', '1');
                p.style.strokeDasharray = '1';
                p.style.strokeDashoffset = '1';
                svg.appendChild(p);
                segments.push({p, rang});
            };
            // Rang = ordre d'apparition : le cœur des rayons d'abord, leurs bouts
            // ensuite (dans l'ordre, sur un même rayon), les anneaux en dernier
            for (let i = 0; i < n; i++) {
                const rangs = [0, 1, 2].map(k => k * 0.3 + hasard(0, 0.35)).sort((a, b) => a - b);
                for (let k = 0; k < 3; k++) tracer([Q[i][k], B[i][k], Q[i][k + 1]], rangs[k]);
                for (const k of [1, 2]) tracer([Q[i][k], ...A[i][k], Q[(i + 1) % n][k]], 0.2 + 0.3 * k + hasard(0, 0.35));
            }
            // Chaque fissure avance en deux temps : elle s'ouvre à moitié, puis se
            // prolonge jusqu'au bout un peu plus tard (deux étapes par fissure)
            const etapes = segments.flatMap(sg => [
                {sg, moitie: 0, rang: sg.rang},
                {sg, moitie: 1, rang: sg.rang + hasard(0.05, 0.3)},
            ]).sort((a, b) => a.rang - b.rang);
            // Le choc ouvre d'un coup les premières fissures ; les autres viennent
            // ensuite, de plus en plus serrées (puissance 0,65 : rares au début)
            const IMPACT = 3, DUREE_FISSURES = T_AVANT_CHUTE - 2;
            const N = etapes.length;
            etapes.forEach((ps, j) => {
                const impact = j < IMPACT;
                ps.t0 = impact ? 0 : DUREE_FISSURES * Math.pow((j - IMPACT + 1) / (N - IMPACT), 0.65);
                ps.duree = impact ? 0.7 : hasard(0.25, 0.6);
                ps.choc = impact ? 18 : 4 + 8 * ps.t0 / DUREE_FISSURES;
            });
            lettre.el.appendChild(svg);
            lettre.svg = svg;
            lettre.segments = segments;
            lettre.etapes = etapes;
            lettre.eclats = eclats;
        }

        // --- 6. Boucle --------------------------------------------------------------
        // Horloge murale commune à tous les onglets : passer de l'un à l'autre en
        // cours de séquence montre le même instant.
        // On ne redessine qu'à chaque nouvelle image de la « pellicule »
        // (IMAGES_PAR_S, 24/s) et pas à chaque rafraîchissement de l'écran
        // (60/s ou plus) : 2,5 fois moins de calcul pendant 2 h 15, sans
        // différence à l'œil, puisque le tremblement saute déjà à 24 images/s.
        // dessiner() ne dépend que de t, donc sauter des rafraîchissements ne
        // change rien à ce qui est montré.
        let t = 0, termine = false, derniereImage = -1;
        // N'écrit un style que s'il change : la plupart des éclats et des
        // fissures restent immobiles d'une image à l'autre, et chaque écriture,
        // même identique, oblige le navigateur à recalculer les styles.
        const poser = (el, prop, v) => {
            const cle = '_trop_' + prop;
            if (el[cle] !== v) { el[cle] = v; el.style[prop] = v; }
        };

        function image() {
            if (termine) return;
            try {
                t = (Date.now() - debut) / 1000;
                const numero = Math.floor(t * IMAGES_PAR_S);
                if (numero !== derniereImage || t >= T_FIN) {
                    derniereImage = numero;
                    dessiner();
                }
                if (t >= T_FIN) return terminer();
                requestAnimationFrame(image);
            } catch (e) {
                terminer();   // en cas de pépin, ne jamais laisser la page bloquée
                throw e;
            }
        }

        function dessiner() {
            const p = pouls(t);
            const numero = Math.floor(t * IMAGES_PAR_S);
            const nouvelleImage = numero !== imageTremble;
            imageTremble = numero;

            // Intensité du tremblement : monte avec le temps, bondit à chaque battement.
            // Dès la première fissure, le mot ne tremble plus : seules les fissures
            // secouent leur lettre, d'un coup sec à chaque fois.
            let force = 0;
            if (t < T_COEUR + 0.3) force = 2 + 9 * borne(t / T_COEUR) + 14 * p + (t < T_ENTREE ? 10 : 0);
            if (nouvelleImage) {
                secousseMot = {x: hasard(-1, 1) * force, y: hasard(-1, 1) * force, r: hasard(-1, 1) * force * 0.05};
                secousse.forEach(s => { s.x = hasard(-1, 1) * force * 0.35; s.y = hasard(-1, 1) * force * 0.35; });
            }

            // Le mot entier avance lentement vers le spectateur et enfle à chaque battement
            const approche = 0.94 + 0.08 * borne(t / T_FISSURE);
            const echelle = t < T_FISSURE ? approche * (1 + 0.09 * p) : approche;
            poser(mot, 'transform', `translate(${secousseMot.x}px, ${secousseMot.y}px) rotate(${secousseMot.r}deg) scale(${echelle})`);

            // Écho fantôme : un contour flou jaillit à chaque « poum »
            const d = dernierPoum(t);
            if (d >= 0 && t < T_FISSURE) {
                const u = borne((t - d) / 0.55);
                poser(echo, 'opacity', String(0.45 * (1 - u)));
                echo.style.transform = `translate(${-secousseMot.x}px, ${-secousseMot.y}px) scale(${approche * (1 + 0.28 * u)})`;
            } else {
                poser(echo, 'opacity', '0');
            }

            lettres.forEach((l, i) => {
                // Entrée : chaque lettre surgit du fond, avec un léger rebond
                const u = borne((t - i * 0.09) / (T_ENTREE - 0.27));
                const s = t < T_ENTREE ? Math.max(0, sortieDos(u)) : 1;
                const tFissure = T_FISSURE + i * ECART_FISSURE;
                if (t >= tFissure && !l.eclats) {
                    fissuresPosees = true;
                    briser(l, i);
                }
                const vieFissure = t - tFissure;

                // Les fissures s'ouvrent à leur heure ; chacune donne un choc à la lettre
                let choc = 0, ouvertes = 0;
                if (l.segments) {
                    l.segments.forEach(sg => { sg.ouvert = 0; });
                    l.etapes.forEach(ps => {
                        const v = vieFissure - ps.t0;
                        if (v < 0) return;
                        ouvertes++;
                        ps.sg.ouvert += 0.5 * (1 - Math.pow(1 - borne(v / ps.duree), 3));
                        if (v < 0.6) choc += ps.choc * Math.exp(-v / 0.09);
                    });
                    l.segments.forEach(sg => { poser(sg.p, 'strokeDashoffset', String(1 - sg.ouvert)); });
                }
                const cx = secousse[i].x + choc * hasard(-1, 1);
                const cy = secousse[i].y + choc * hasard(-1, 1);
                poser(l.el, 'transform', `translate(${cx}px, ${cy}px) scale(${s})`);
                poser(l.el, 'opacity', String(borne(u * 3)));
                if (!l.eclats) return;

                // La lettre se disjoint à mesure que les fissures s'ouvrent
                const disjoint = ouvertes / l.etapes.length;
                l.eclats.forEach(e => {
                    const tc = t - tFissure - T_AVANT_CHUTE - e.retard;
                    if (tc <= 0) {
                        // Avant la chute : les éclats s'écartent à peine, la lettre se disjoint
                        const ecart = e.ecart * disjoint;
                        poser(e.el, 'transform', `translate(${e.ux * ecart}px, ${e.uy * ecart}px)`);
                        return;
                    }
                    if (tc > DUREE_CHUTE + 0.5) {
                        // Tombé hors de l'écran depuis longtemps : on le cache une
                        // fois pour toutes au lieu de le recalculer jusqu'à la fin.
                        poser(e.el, 'visibility', 'hidden');
                        return;
                    }
                    const g = 1600;
                    const x =e.ux * e.ecart + e.vx * tc;
                    const y = e.uy * e.ecart + e.vy * tc + 0.5 * g * tc * tc;
                    poser(e.el, 'transform',
                        `translate3d(${x}px, ${y}px, ${e.vz * 120 * tc}px) rotateX(${e.rx * tc}deg) rotateZ(${e.rz * tc}deg)`);
                });
                // Les traits de fissure s'effacent quand les morceaux se détachent
                const tChute = tFissure + T_AVANT_CHUTE;
                poser(l.el, 'color', t > tChute ? 'transparent' : '');
                if (l.svg && t > tChute) poser(l.svg, 'opacity', String(1 - borne((t - tChute) / 0.15)));
            });

            // Fondu final : le noir se retire et la page réapparaît
            hote.style.setProperty('opacity', String(1 - borne((t - T_FONDU) / (T_FIN - T_FONDU))), 'important');
        }

        // --- 7. Fin -------------------------------------------------------------------
        function terminer() {
            if (termine) return;
            termine = true;
            EVENEMENTS.forEach(ev => window.removeEventListener(ev, bloquer, OPTIONS));
            document.removeEventListener('play', pasDeLecture, true);
            removeEventListener('resize', surRedimension);
            guetteur.disconnect();
            if (corpsInerte) corpsInerte.inert = false;
            if (debordementAvant) html.style.setProperty('overflow', debordementAvant, prioriteAvant);
            else html.style.removeProperty('overflow');
            if (html.getAttribute('style') === '') html.removeAttribute('style');
            try { hote.hidePopover(); } catch (e) { /* pas de popover */ }
            hote.remove();
            surFin();
        }

        // --- 8. Départ ------------------------------------------------------------------
        // L'écran est déjà noir ; l'animation part dès que la police est prête.
        policePrete.then(() => {
            if (termine) return;
            ajuster();
            requestAnimationFrame(image);
        });

        // Arrêt anticipé (article ou post en lecture à l'écran) : la page est
        // rendue sans fondu, la séquence continue ailleurs sur la même horloge
        return terminer;
    }
})();
