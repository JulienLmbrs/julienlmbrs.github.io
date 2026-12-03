"use strict";

const boutonsJeux = document.querySelectorAll("[data-jeu-select]");
const panneauxJeux = document.querySelectorAll("[data-jeu-panel]");
let mettreEnPauseSnakeSiActif = function () {};

boutonsJeux.forEach(function (bouton) {
  bouton.addEventListener("click", function () {
    const jeuChoisi = bouton.dataset.jeuSelect;

    boutonsJeux.forEach(function (autreBouton) {
      autreBouton.setAttribute(
        "aria-pressed",
        String(autreBouton === bouton)
      );
    });

    panneauxJeux.forEach(function (panneau) {
      panneau.hidden = panneau.dataset.jeuPanel !== jeuChoisi;
    });

    if (jeuChoisi !== "snake") {
      mettreEnPauseSnakeSiActif();
    }
  });
});

function majBoutonsMode(boutons, modeActif, cleDataset) {
  boutons.forEach(function (bouton) {
    bouton.setAttribute("aria-pressed", String(bouton.dataset[cleDataset] === modeActif));
  });
}

function libelleNiveau(niveau) {
  return {
    facile: "Facile",
    normal: "Normal",
    difficile: "Difficile"
  }[niveau] || "Normal";
}

/* =========================
   1. MORPION (2J / vs Bot)
   ========================= */
const lignesGagnantesMorpion = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

const grilleMorpion = document.querySelector(".morpion-grille");
const statutMorpion = document.querySelector("[data-morpion-statut]");
const legendeMorpion = document.querySelector("[data-morpion-legende]");
const boutonsModeMorpion = document.querySelectorAll("[data-morpion-mode]");
const blocNiveauxMorpion = document.querySelector("[data-morpion-niveaux]");
const boutonsNiveauMorpion = document.querySelectorAll("[data-morpion-niveau]");
const casesMorpion = Array.from(grilleMorpion.querySelectorAll("[data-case]"));
let plateauMorpion = Array(9).fill(0);
let joueurMorpion = 1;
let partieMorpionTerminee = false;
let modeMorpion = "2p";
let niveauMorpion = "normal";
let verrouMorpion = false;
let timerMorpion = null;

function afficherStatutMorpion(message, joueur) {
  statutMorpion.textContent = message;
  statutMorpion.dataset.joueur = joueur ? String(joueur) : "termine";
}

function nomJoueurMorpion(joueur) {
  if (modeMorpion === "bot") {
    return joueur === 1 ? "Vous" : "le Bot";
  }
  return `le joueur ${joueur}`;
}

function verifierGagnantMorpion(plateau, joueur) {
  return lignesGagnantesMorpion.find(function (ligne) {
    return ligne.every(function (caseIndex) {
      return plateau[caseIndex] === joueur;
    });
  }) || null;
}

function minimaxMorpion(plateau, profondeur, estBot) {
  if (verifierGagnantMorpion(plateau, 2)) {
    return 10 - profondeur;
  }
  if (verifierGagnantMorpion(plateau, 1)) {
    return profondeur - 10;
  }
  if (plateau.every(function (v) { return v !== 0; })) {
    return 0;
  }

  let meilleurScore = estBot ? -Infinity : Infinity;
  for (let i = 0; i < 9; i += 1) {
    if (plateau[i] === 0) {
      plateau[i] = estBot ? 2 : 1;
      const score = minimaxMorpion(plateau, profondeur + 1, !estBot);
      plateau[i] = 0;
      meilleurScore = estBot
        ? Math.max(meilleurScore, score)
        : Math.min(meilleurScore, score);
    }
  }
  return meilleurScore;
}

function trouverCoupImmediatMorpion(joueur) {
  for (let i = 0; i < 9; i += 1) {
    if (plateauMorpion[i] === 0) {
      plateauMorpion[i] = joueur;
      const gagne = Boolean(verifierGagnantMorpion(plateauMorpion, joueur));
      plateauMorpion[i] = 0;
      if (gagne) return i;
    }
  }
  return -1;
}

function choisirCoupBotMorpion() {
  const casesLibres = [];
  for (let i = 0; i < 9; i += 1) {
    if (plateauMorpion[i] === 0) casesLibres.push(i);
  }

  if (niveauMorpion === "facile") {
    return casesLibres[Math.floor(Math.random() * casesLibres.length)];
  }

  if (niveauMorpion === "normal") {
    const coupGagnant = trouverCoupImmediatMorpion(2);
    if (coupGagnant !== -1) return coupGagnant;

    if (Math.random() < 0.75) {
      const coupBlocage = trouverCoupImmediatMorpion(1);
      if (coupBlocage !== -1) return coupBlocage;
    }

    return casesLibres[Math.floor(Math.random() * casesLibres.length)];
  }

  let meilleurScore = -Infinity;
  const meilleursCoups = [];

  for (const i of casesLibres) {
    plateauMorpion[i] = 2;
    const score = minimaxMorpion(plateauMorpion, 0, false);
    plateauMorpion[i] = 0;

    if (score > meilleurScore) {
      meilleurScore = score;
      meilleursCoups.length = 0;
      meilleursCoups.push(i);
    } else if (score === meilleurScore) {
      meilleursCoups.push(i);
    }
  }

  return meilleursCoups[Math.floor(Math.random() * meilleursCoups.length)];
}

function jouerCoupMorpion(index) {
  const caseMorpion = casesMorpion[index];
  const symbole = joueurMorpion === 1 ? "X" : "O";
  plateauMorpion[index] = joueurMorpion;
  caseMorpion.textContent = symbole;
  caseMorpion.classList.add(joueurMorpion === 1 ? "morpion-case--x" : "morpion-case--o");
  caseMorpion.disabled = true;
  caseMorpion.setAttribute(
    "aria-label",
    `Ligne ${Math.floor(index / 3) + 1}, colonne ${(index % 3) + 1}, ${symbole}`
  );

  const ligneGagnante = verifierGagnantMorpion(plateauMorpion, joueurMorpion);
  if (ligneGagnante) {
    partieMorpionTerminee = true;
    ligneGagnante.forEach(function (caseIndex) {
      casesMorpion[caseIndex].classList.add("morpion-case--gagnante");
    });
    casesMorpion.forEach(function (caseElement) {
      caseElement.disabled = true;
    });
    afficherStatutMorpion(
      modeMorpion === "bot"
        ? (joueurMorpion === 1 ? "Vous remportez la partie !" : "Le Bot remporte la partie !")
        : `Le joueur ${joueurMorpion} remporte la partie !`,
      0
    );
    return;
  }

  if (plateauMorpion.every(function (caseIndex) { return caseIndex !== 0; })) {
    partieMorpionTerminee = true;
    casesMorpion.forEach(function (caseElement) {
      caseElement.disabled = true;
    });
    afficherStatutMorpion("Match nul !", 0);
    return;
  }

  joueurMorpion = joueurMorpion === 1 ? 2 : 1;
  if (modeMorpion === "bot" && joueurMorpion === 2) {
    verrouMorpion = true;
    afficherStatutMorpion("Tour du Bot — O...", 2);
    timerMorpion = setTimeout(function () {
      timerMorpion = null;
      verrouMorpion = false;
      if (!partieMorpionTerminee) {
        jouerCoupMorpion(choisirCoupBotMorpion());
      }
    }, 260);
    return;
  }

  afficherStatutMorpion(
    modeMorpion === "bot"
      ? "Votre tour — X"
      : `Tour du joueur ${joueurMorpion} — ${joueurMorpion === 1 ? "X" : "O"}`,
    joueurMorpion
  );
}

function rejouerMorpion() {
  if (timerMorpion !== null) {
    clearTimeout(timerMorpion);
    timerMorpion = null;
  }

  plateauMorpion = Array(9).fill(0);
  joueurMorpion = 1;
  partieMorpionTerminee = false;
  verrouMorpion = false;

  casesMorpion.forEach(function (caseMorpion, index) {
    const ligne = Math.floor(index / 3) + 1;
    const colonne = (index % 3) + 1;

    caseMorpion.textContent = "";
    caseMorpion.disabled = false;
    caseMorpion.className = "morpion-case";
    caseMorpion.setAttribute("aria-label", `Ligne ${ligne}, colonne ${colonne}`);
  });

  legendeMorpion.textContent = modeMorpion === "bot"
    ? `Vous : X · Bot (${libelleNiveau(niveauMorpion)}) : O`
    : "Joueur 1 : X · Joueur 2 : O";

  afficherStatutMorpion(
    modeMorpion === "bot" ? "Votre tour — X" : "Tour du joueur 1 — X",
    1
  );
}

boutonsModeMorpion.forEach(function (bouton) {
  bouton.addEventListener("click", function () {
    modeMorpion = bouton.dataset.morpionMode;
    majBoutonsMode(boutonsModeMorpion, modeMorpion, "morpionMode");
    blocNiveauxMorpion.hidden = modeMorpion !== "bot";
    rejouerMorpion();
  });
});

boutonsNiveauMorpion.forEach(function (bouton) {
  bouton.addEventListener("click", function () {
    niveauMorpion = bouton.dataset.morpionNiveau;
    majBoutonsMode(boutonsNiveauMorpion, niveauMorpion, "morpionNiveau");
    rejouerMorpion();
  });
});

grilleMorpion.addEventListener("click", function (evenement) {
  const caseMorpion = evenement.target.closest("[data-case]");
  if (!caseMorpion || partieMorpionTerminee || verrouMorpion || caseMorpion.disabled) {
    return;
  }
  jouerCoupMorpion(Number(caseMorpion.dataset.case));
});

document.querySelector("[data-morpion-rejouer]").addEventListener("click", rejouerMorpion);

/* =============================
   2. PUISSANCE 4 (2J / vs Bot)
   ============================= */
const nombreLignes = 6;
const nombreColonnes = 7;
const grillePuissance = document.querySelector("[data-puissance-grille]");
const statutPuissance = document.querySelector("[data-puissance-statut]");
const legendePuissance = document.querySelector("[data-puissance-legende]");
const boutonsModePuissance = document.querySelectorAll("[data-puissance-mode]");
const blocNiveauxPuissance = document.querySelector("[data-puissance-niveaux]");
const boutonsNiveauPuissance = document.querySelectorAll("[data-puissance-niveau]");
let plateauPuissance = [];
let joueurPuissance = 1;
let partiePuissanceTerminee = false;
let modePuissance = "2p";
let niveauPuissance = "normal";
let verrouPuissance = false;
let timerPuissance = null;

function creerGrillePuissance() {
  for (let colonne = 0; colonne < nombreColonnes; colonne += 1) {
    const boutonColonne = document.createElement("button");
    boutonColonne.className = "puissance-colonne";
    boutonColonne.type = "button";
    boutonColonne.dataset.colonne = String(colonne);
    boutonColonne.setAttribute("aria-label", `Jouer dans la colonne ${colonne + 1}`);

    for (let ligne = 0; ligne < nombreLignes; ligne += 1) {
      const casePuissance = document.createElement("span");
      const pion = document.createElement("span");

      casePuissance.className = "puissance-case";
      casePuissance.dataset.ligne = String(ligne);
      pion.className = "pion";
      pion.setAttribute("aria-hidden", "true");
      casePuissance.append(pion);
      boutonColonne.append(casePuissance);
    }

    grillePuissance.append(boutonColonne);
  }
}

function afficherStatutPuissance(message, joueur) {
  statutPuissance.textContent = message;
  statutPuissance.dataset.joueur = joueur ? String(joueur) : "termine";
}

function ligneLibreColonne(colonne) {
  for (let ligne = nombreLignes - 1; ligne >= 0; ligne -= 1) {
    if (plateauPuissance[ligne][colonne] === 0) {
      return ligne;
    }
  }
  return -1;
}

function trouverAlignement(ligne, colonne, joueur) {
  const directions = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1]
  ];

  for (const [deltaLigne, deltaColonne] of directions) {
    const alignement = [{ ligne: ligne, colonne: colonne }];

    for (const sens of [-1, 1]) {
      let ligneVoisine = ligne + deltaLigne * sens;
      let colonneVoisine = colonne + deltaColonne * sens;

      while (
        ligneVoisine >= 0 &&
        ligneVoisine < nombreLignes &&
        colonneVoisine >= 0 &&
        colonneVoisine < nombreColonnes &&
        plateauPuissance[ligneVoisine][colonneVoisine] === joueur
      ) {
        alignement.push({ ligne: ligneVoisine, colonne: colonneVoisine });
        ligneVoisine += deltaLigne * sens;
        colonneVoisine += deltaColonne * sens;
      }
    }

    if (alignement.length >= 4) {
      return alignement;
    }
  }

  return [];
}

function evaluerFenetrePuissance(fenetre, joueur) {
  const adverse = joueur === 2 ? 1 : 2;
  let nbJoueur = 0;
  let nbAdverse = 0;
  let nbVide = 0;

  for (const valeur of fenetre) {
    if (valeur === joueur) nbJoueur += 1;
    else if (valeur === adverse) nbAdverse += 1;
    else nbVide += 1;
  }

  if (nbJoueur === 4) return 1000;
  if (nbJoueur === 3 && nbVide === 1) return 12;
  if (nbJoueur === 2 && nbVide === 2) return 3;
  if (nbAdverse === 3 && nbVide === 1) return -18;
  return 0;
}

function evaluerPlateauPuissance(joueur) {
  let score = 0;
  const colCentre = Math.floor(nombreColonnes / 2);

  for (let l = 0; l < nombreLignes; l += 1) {
    if (plateauPuissance[l][colCentre] === joueur) {
      score += 4;
    }
  }

  for (let l = 0; l < nombreLignes; l += 1) {
    for (let c = 0; c <= nombreColonnes - 4; c += 1) {
      score += evaluerFenetrePuissance(
        [plateauPuissance[l][c], plateauPuissance[l][c + 1], plateauPuissance[l][c + 2], plateauPuissance[l][c + 3]],
        joueur
      );
    }
  }

  for (let c = 0; c < nombreColonnes; c += 1) {
    for (let l = 0; l <= nombreLignes - 4; l += 1) {
      score += evaluerFenetrePuissance(
        [plateauPuissance[l][c], plateauPuissance[l + 1][c], plateauPuissance[l + 2][c], plateauPuissance[l + 3][c]],
        joueur
      );
    }
  }

  for (let l = 0; l <= nombreLignes - 4; l += 1) {
    for (let c = 0; c <= nombreColonnes - 4; c += 1) {
      score += evaluerFenetrePuissance(
        [plateauPuissance[l][c], plateauPuissance[l + 1][c + 1], plateauPuissance[l + 2][c + 2], plateauPuissance[l + 3][c + 3]],
        joueur
      );
      score += evaluerFenetrePuissance(
        [plateauPuissance[l + 3][c], plateauPuissance[l + 2][c + 1], plateauPuissance[l + 1][c + 2], plateauPuissance[l][c + 3]],
        joueur
      );
    }
  }

  return score;
}

function minimaxPuissance(profondeur, alpha, beta, estBot) {
  const colonnesValides = [];
  for (const c of [3, 2, 4, 1, 5, 0, 6]) {
    if (ligneLibreColonne(c) !== -1) colonnesValides.push(c);
  }

  if (colonnesValides.length === 0) {
    return { score: 0, colonne: -1 };
  }

  for (const c of colonnesValides) {
    const l = ligneLibreColonne(c);
    const joueurTest = estBot ? 2 : 1;
    plateauPuissance[l][c] = joueurTest;
    const gagne = trouverAlignement(l, c, joueurTest).length >= 4;
    plateauPuissance[l][c] = 0;
    if (gagne) {
      return {
        score: estBot ? 100000 + profondeur : -100000 - profondeur,
        colonne: c
      };
    }
  }

  if (profondeur === 0) {
    return { score: evaluerPlateauPuissance(2), colonne: colonnesValides[0] };
  }

  let meilleureColonne = colonnesValides[0];
  let meilleurScore = estBot ? -Infinity : Infinity;

  for (const c of colonnesValides) {
    const l = ligneLibreColonne(c);
    plateauPuissance[l][c] = estBot ? 2 : 1;
    const resultat = minimaxPuissance(profondeur - 1, alpha, beta, !estBot);
    plateauPuissance[l][c] = 0;

    if (estBot) {
      if (resultat.score > meilleurScore) {
        meilleurScore = resultat.score;
        meilleureColonne = c;
      }
      alpha = Math.max(alpha, meilleurScore);
    } else {
      if (resultat.score < meilleurScore) {
        meilleurScore = resultat.score;
        meilleureColonne = c;
      }
      beta = Math.min(beta, meilleurScore);
    }

    if (alpha >= beta) break;
  }

  return { score: meilleurScore, colonne: meilleureColonne };
}

function choisirColonneBotPuissance() {
  const colonnesValides = [];
  for (let c = 0; c < nombreColonnes; c += 1) {
    if (ligneLibreColonne(c) !== -1) {
      colonnesValides.push(c);
    }
  }

  if (niveauPuissance === "facile") {
    if (Math.random() < 0.35) {
      for (const c of colonnesValides) {
        const l = ligneLibreColonne(c);
        plateauPuissance[l][c] = 2;
        const gagne = trouverAlignement(l, c, 2).length >= 4;
        plateauPuissance[l][c] = 0;
        if (gagne) return c;
      }
    }
    return colonnesValides[Math.floor(Math.random() * colonnesValides.length)];
  }

  if (niveauPuissance === "difficile") {
    return minimaxPuissance(4, -Infinity, Infinity, true).colonne;
  }

  // Niveau normal : gagne ou bloque immédiatement, sinon heuristique simple
  for (const c of colonnesValides) {
    const l = ligneLibreColonne(c);
    plateauPuissance[l][c] = 2;
    const gagne = trouverAlignement(l, c, 2).length >= 4;
    plateauPuissance[l][c] = 0;
    if (gagne) return c;
  }

  for (const c of colonnesValides) {
    const l = ligneLibreColonne(c);
    plateauPuissance[l][c] = 1;
    const menace = trouverAlignement(l, c, 1).length >= 4;
    plateauPuissance[l][c] = 0;
    if (menace) return c;
  }

  let meilleurScore = -Infinity;
  const meilleuresColonnes = [];

  for (const c of colonnesValides) {
    const l = ligneLibreColonne(c);
    plateauPuissance[l][c] = 2;
    let score = evaluerPlateauPuissance(2) - Math.abs(c - 3) * 1.5;

    if (l > 0) {
      plateauPuissance[l - 1][c] = 1;
      if (trouverAlignement(l - 1, c, 1).length >= 4) {
        score -= 500;
      }
      plateauPuissance[l - 1][c] = 0;
    }

    plateauPuissance[l][c] = 0;

    if (score > meilleurScore) {
      meilleurScore = score;
      meilleuresColonnes.length = 0;
      meilleuresColonnes.push(c);
    } else if (score === meilleurScore) {
      meilleuresColonnes.push(c);
    }
  }

  return meilleuresColonnes[Math.floor(Math.random() * meilleuresColonnes.length)];
}

function jouerColonnePuissance(colonne) {
  const ligneDisponible = ligneLibreColonne(colonne);
  const boutonColonne = grillePuissance.querySelector(`[data-colonne="${colonne}"]`);

  if (ligneDisponible === -1 || !boutonColonne) {
    return;
  }

  plateauPuissance[ligneDisponible][colonne] = joueurPuissance;
  const pion = boutonColonne.querySelector(`[data-ligne="${ligneDisponible}"] .pion`);
  pion.classList.add(`pion--joueur-${joueurPuissance}`, "pion--tombe");
  boutonColonne.disabled = plateauPuissance[0][colonne] !== 0;

  const alignement = trouverAlignement(ligneDisponible, colonne, joueurPuissance);
  if (alignement.length >= 4) {
    partiePuissanceTerminee = true;
    alignement.forEach(function (position) {
      const caseGagnante = grillePuissance.querySelector(
        `[data-colonne="${position.colonne}"] [data-ligne="${position.ligne}"] .pion`
      );
      caseGagnante.classList.add("pion--gagnant");
    });
    grillePuissance.querySelectorAll(".puissance-colonne").forEach(function (bouton) {
      bouton.disabled = true;
    });
    afficherStatutPuissance(
      modePuissance === "bot"
        ? (joueurPuissance === 1 ? "Vous remportez la partie !" : "Le Bot remporte la partie !")
        : `Le joueur ${joueurPuissance} remporte la partie !`,
      0
    );
    return;
  }

  if (plateauPuissance.every(function (ligne) {
    return ligne.every(function (casePuissance) { return casePuissance !== 0; });
  })) {
    partiePuissanceTerminee = true;
    grillePuissance.querySelectorAll(".puissance-colonne").forEach(function (bouton) {
      bouton.disabled = true;
    });
    afficherStatutPuissance("Match nul !", 0);
    return;
  }

  joueurPuissance = joueurPuissance === 1 ? 2 : 1;
  if (modePuissance === "bot" && joueurPuissance === 2) {
    verrouPuissance = true;
    afficherStatutPuissance("Tour du Bot...", 2);
    timerPuissance = setTimeout(function () {
      timerPuissance = null;
      verrouPuissance = false;
      if (!partiePuissanceTerminee) {
        jouerColonnePuissance(choisirColonneBotPuissance());
      }
    }, 320);
    return;
  }

  afficherStatutPuissance(
    modePuissance === "bot"
      ? "Votre tour — vert"
      : `Tour du joueur ${joueurPuissance} — ${joueurPuissance === 1 ? "vert" : "joueur 2"}`,
    joueurPuissance
  );
}

function rejouerPuissance() {
  if (timerPuissance !== null) {
    clearTimeout(timerPuissance);
    timerPuissance = null;
  }

  plateauPuissance = Array.from({ length: nombreLignes }, function () {
    return Array(nombreColonnes).fill(0);
  });
  joueurPuissance = 1;
  partiePuissanceTerminee = false;
  verrouPuissance = false;

  grillePuissance.querySelectorAll(".puissance-colonne").forEach(function (boutonColonne) {
    boutonColonne.disabled = false;
    boutonColonne.querySelectorAll(".pion").forEach(function (pion) {
      pion.className = "pion";
    });
  });

  legendePuissance.textContent = modePuissance === "bot"
    ? `Vous : vert · Bot (${libelleNiveau(niveauPuissance)}) : contraste`
    : "Joueur 1 : vert · Joueur 2 : contraste";

  afficherStatutPuissance(
    modePuissance === "bot" ? "Votre tour — vert" : "Tour du joueur 1 — vert",
    1
  );
}

boutonsModePuissance.forEach(function (bouton) {
  bouton.addEventListener("click", function () {
    modePuissance = bouton.dataset.puissanceMode;
    majBoutonsMode(boutonsModePuissance, modePuissance, "puissanceMode");
    blocNiveauxPuissance.hidden = modePuissance !== "bot";
    rejouerPuissance();
  });
});

boutonsNiveauPuissance.forEach(function (bouton) {
  bouton.addEventListener("click", function () {
    niveauPuissance = bouton.dataset.puissanceNiveau;
    majBoutonsMode(boutonsNiveauPuissance, niveauPuissance, "puissanceNiveau");
    rejouerPuissance();
  });
});

grillePuissance.addEventListener("click", function (evenement) {
  const boutonColonne = evenement.target.closest("[data-colonne]");
  if (!boutonColonne || partiePuissanceTerminee || verrouPuissance || boutonColonne.disabled) {
    return;
  }
  jouerColonnePuissance(Number(boutonColonne.dataset.colonne));
});

document.querySelector("[data-puissance-rejouer]").addEventListener("click", rejouerPuissance);

/* =========================
   3. MEMORY (2J / vs Bot)
   ========================= */
const symbolesMemory = ["{}", "</>", "[]", "=>", "&&", "//", "01", "λ"];
const grilleMemory = document.querySelector("[data-memory-grille]");
const statutMemory = document.querySelector("[data-memory-statut]");
const scoreMemory = document.querySelector("[data-memory-score]");
const boutonsModeMemory = document.querySelectorAll("[data-memory-mode]");
const blocNiveauxMemory = document.querySelector("[data-memory-niveaux]");
const boutonsNiveauMemory = document.querySelectorAll("[data-memory-niveau]");
let cartesMemory = [];
let cartesRetournees = [];
let scoresMemory = [0, 0];
let joueurMemory = 1;
let verrouMemory = false;
let partieMemoryTerminee = false;
let timerMemory = null;
let timerBotMemory = null;
let modeMemory = "2p";
let niveauMemory = "normal";
let memoireBot = [];

function melangerTableau(elements) {
  const copie = elements.slice();
  for (let i = copie.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

function capaciteMemoireBot() {
  return {
    facile: 2,
    normal: 6,
    difficile: 16
  }[niveauMemory] || 6;
}

function memoriserCarteBot(index, symbole) {
  memoireBot = memoireBot.filter(function (entree) {
    return entree.index !== index;
  });
  memoireBot.push({ index: index, symbole: symbole });
  const limite = capaciteMemoireBot();
  while (memoireBot.length > limite) {
    memoireBot.shift();
  }
}

function afficherStatutMemory(message, joueur) {
  statutMemory.textContent = message;
  statutMemory.dataset.joueur = joueur ? String(joueur) : "termine";
  const etiquette2 = modeMemory === "bot" ? `Bot (${libelleNiveau(niveauMemory)})` : "Joueur 2";
  scoreMemory.textContent = `Joueur 1 : ${scoresMemory[0]} · ${etiquette2} : ${scoresMemory[1]}`;
}

function creerGrilleMemory() {
  grilleMemory.innerHTML = "";
  cartesMemory.forEach(function (carte, index) {
    const boutonCarte = document.createElement("button");
    boutonCarte.className = "memory-carte";
    boutonCarte.type = "button";
    boutonCarte.dataset.memoryIndex = String(index);
    boutonCarte.setAttribute("aria-pressed", "false");
    boutonCarte.setAttribute("aria-label", `Carte ${index + 1}, face cachée`);
    boutonCarte.textContent = "?";
    grilleMemory.append(boutonCarte);
  });
}

function planifierTourBotMemory() {
  if (partieMemoryTerminee || modeMemory !== "bot" || joueurMemory !== 2) {
    return;
  }

  verrouMemory = true;
  timerBotMemory = setTimeout(function () {
    timerBotMemory = null;
    if (partieMemoryTerminee) return;

    const memoireValide = memoireBot.filter(function (entree) {
      return cartesMemory[entree.index].proprietaire === 0;
    });

    let premierChoix = null;
    let secondChoix = null;
    const utiliserMemoire = niveauMemory !== "facile" || Math.random() < 0.65;

    // Chercher une paire connue selon la mémoire du niveau choisi
    if (utiliserMemoire) {
      for (let i = 0; i < memoireValide.length; i += 1) {
        for (let j = i + 1; j < memoireValide.length; j += 1) {
          if (memoireValide[i].symbole === memoireValide[j].symbole) {
            premierChoix = memoireValide[i].index;
            secondChoix = memoireValide[j].index;
            break;
          }
        }
        if (premierChoix !== null) break;
      }
    }

    const disponibles = [];
    cartesMemory.forEach(function (carte, idx) {
      if (carte.proprietaire === 0) disponibles.push(idx);
    });

    if (premierChoix === null) {
      premierChoix = disponibles[Math.floor(Math.random() * disponibles.length)];
    }

    retournerCarteMemory(premierChoix, true);

    timerBotMemory = setTimeout(function () {
      timerBotMemory = null;
      if (partieMemoryTerminee) return;

      if (secondChoix === null) {
        const correspondance = utiliserMemoire
          ? memoireBot.find(function (entree) {
            return entree.index !== premierChoix &&
              cartesMemory[entree.index].proprietaire === 0 &&
              entree.symbole === cartesMemory[premierChoix].symbole;
          })
          : null;

        if (correspondance) {
          secondChoix = correspondance.index;
        } else {
          const restants = disponibles.filter(function (idx) { return idx !== premierChoix; });
          secondChoix = restants[Math.floor(Math.random() * restants.length)];
        }
      }

      verrouMemory = false;
      retournerCarteMemory(secondChoix, true);
    }, 400);
  }, 420);
}

function retournerCarteMemory(index, parBot) {
  const carte = cartesMemory[index];
  const boutonCarte = grilleMemory.querySelector(`[data-memory-index="${index}"]`);

  if (!boutonCarte || carte.proprietaire !== 0 || cartesRetournees.includes(index)) {
    return;
  }

  cartesRetournees.push(index);
  memoriserCarteBot(index, carte.symbole);
  boutonCarte.classList.add("memory-carte--retournee");
  boutonCarte.textContent = carte.symbole;
  boutonCarte.setAttribute("aria-pressed", "true");
  boutonCarte.setAttribute("aria-label", `Carte ${index + 1}, symbole ${carte.symbole}`);

  if (cartesRetournees.length < 2) {
    return;
  }

  const [premierIndex, secondIndex] = cartesRetournees;
  const premiereCarte = cartesMemory[premierIndex];
  const secondeCarte = cartesMemory[secondIndex];

  if (premiereCarte.symbole === secondeCarte.symbole) {
    premiereCarte.proprietaire = joueurMemory;
    secondeCarte.proprietaire = joueurMemory;
    scoresMemory[joueurMemory - 1] += 1;

    [premierIndex, secondIndex].forEach(function (carteIndex) {
      const element = grilleMemory.querySelector(`[data-memory-index="${carteIndex}"]`);
      element.classList.add(`memory-carte--trouvee-${joueurMemory}`);
      element.disabled = true;
      element.setAttribute(
        "aria-label",
        `Carte ${carteIndex + 1}, symbole ${cartesMemory[carteIndex].symbole}, trouvée`
      );
    });

    cartesRetournees = [];

    if (scoresMemory[0] + scoresMemory[1] === symbolesMemory.length) {
      partieMemoryTerminee = true;
      if (scoresMemory[0] === scoresMemory[1]) {
        afficherStatutMemory(`Égalité (${scoresMemory[0]} à ${scoresMemory[1]}) !`, 0);
      } else {
        const gagnant = scoresMemory[0] > scoresMemory[1] ? 1 : 2;
        const texteGagnant = modeMemory === "bot"
          ? (gagnant === 1 ? "Vous remportez la partie" : "Le Bot remporte la partie")
          : `Le joueur ${gagnant} remporte la partie`;
        afficherStatutMemory(`${texteGagnant} (${scoresMemory[0]} à ${scoresMemory[1]}) !`, 0);
      }
      return;
    }

    const etiquette = modeMemory === "bot" && joueurMemory === 2 ? "Bot" : `Joueur ${joueurMemory}`;
    afficherStatutMemory(
      `Paire trouvée ! ${etiquette} rejoue — J1 : ${scoresMemory[0]} · ${modeMemory === "bot" ? "Bot" : "J2"} : ${scoresMemory[1]}`,
      joueurMemory
    );

    if (modeMemory === "bot" && joueurMemory === 2 && parBot) {
      planifierTourBotMemory();
    }
    return;
  }

  verrouMemory = true;
  timerMemory = setTimeout(function () {
    [premierIndex, secondIndex].forEach(function (carteIndex) {
      const element = grilleMemory.querySelector(`[data-memory-index="${carteIndex}"]`);
      element.classList.remove("memory-carte--retournee");
      element.textContent = "?";
      element.setAttribute("aria-pressed", "false");
      element.setAttribute("aria-label", `Carte ${carteIndex + 1}, face cachée`);
    });

    cartesRetournees = [];
    joueurMemory = joueurMemory === 1 ? 2 : 1;
    verrouMemory = false;
    timerMemory = null;

    const etiquetteTour = modeMemory === "bot"
      ? (joueurMemory === 1 ? "Votre tour" : "Tour du Bot...")
      : `Tour du joueur ${joueurMemory}`;
    afficherStatutMemory(
      `${etiquetteTour} — J1 : ${scoresMemory[0]} · ${modeMemory === "bot" ? "Bot" : "J2"} : ${scoresMemory[1]}`,
      joueurMemory
    );

    if (modeMemory === "bot" && joueurMemory === 2) {
      planifierTourBotMemory();
    }
  }, 750);
}

function rejouerMemory() {
  if (timerMemory !== null) {
    clearTimeout(timerMemory);
    timerMemory = null;
  }
  if (timerBotMemory !== null) {
    clearTimeout(timerBotMemory);
    timerBotMemory = null;
  }

  cartesMemory = melangerTableau(symbolesMemory.concat(symbolesMemory)).map(function (symbole) {
    return { symbole: symbole, proprietaire: 0 };
  });
  cartesRetournees = [];
  memoireBot = [];
  scoresMemory = [0, 0];
  joueurMemory = 1;
  verrouMemory = false;
  partieMemoryTerminee = false;

  creerGrilleMemory();
  afficherStatutMemory(
    modeMemory === "bot" ? "Votre tour — J1 : 0 · Bot : 0" : "Tour du joueur 1 — J1 : 0 · J2 : 0",
    1
  );
}

boutonsModeMemory.forEach(function (bouton) {
  bouton.addEventListener("click", function () {
    modeMemory = bouton.dataset.memoryMode;
    majBoutonsMode(boutonsModeMemory, modeMemory, "memoryMode");
    blocNiveauxMemory.hidden = modeMemory !== "bot";
    rejouerMemory();
  });
});

boutonsNiveauMemory.forEach(function (bouton) {
  bouton.addEventListener("click", function () {
    niveauMemory = bouton.dataset.memoryNiveau;
    majBoutonsMode(boutonsNiveauMemory, niveauMemory, "memoryNiveau");
    rejouerMemory();
  });
});

grilleMemory.addEventListener("click", function (evenement) {
  const boutonCarte = evenement.target.closest("[data-memory-index]");
  if (!boutonCarte || verrouMemory || partieMemoryTerminee) {
    return;
  }
  if (modeMemory === "bot" && joueurMemory === 2) {
    return;
  }
  retournerCarteMemory(Number(boutonCarte.dataset.memoryIndex), false);
});

document.querySelector("[data-memory-rejouer]").addEventListener("click", rejouerMemory);

/* =======================
   4. DÉMINEUR (9x9, 10)
   ======================= */
const tailleDemineur = 9;
const totalMinesDemineur = 10;
const grilleDemineur = document.querySelector("[data-demineur-grille]");
const statutDemineur = document.querySelector("[data-demineur-statut]");
const boutonDrapeauDemineur = document.querySelector("[data-demineur-drapeau]");
let plateauDemineur = [];
let minesPlaceesDemineur = false;
let partieDemineurTerminee = false;
let modeDrapeauDemineur = false;

function afficherStatutDemineur(message, etat) {
  statutDemineur.textContent = message;
  statutDemineur.dataset.joueur = etat || "1";
}

function compterDrapeauxDemineur() {
  let total = 0;
  for (let l = 0; l < tailleDemineur; l += 1) {
    for (let c = 0; c < tailleDemineur; c += 1) {
      if (plateauDemineur[l][c].drapeau) total += 1;
    }
  }
  return total;
}

function majStatutMinesDemineur() {
  const restantes = totalMinesDemineur - compterDrapeauxDemineur();
  afficherStatutDemineur(`Mines restantes : ${restantes}`, "1");
}

function placerMinesDemineur(ligneSure, colonneSure) {
  const candidates = [];
  for (let l = 0; l < tailleDemineur; l += 1) {
    for (let c = 0; c < tailleDemineur; c += 1) {
      if (Math.abs(l - ligneSure) <= 1 && Math.abs(c - colonneSure) <= 1) {
        continue;
      }
      candidates.push({ l: l, c: c });
    }
  }

  melangerTableau(candidates).slice(0, totalMinesDemineur).forEach(function (pos) {
    plateauDemineur[pos.l][pos.c].mine = true;
  });

  for (let l = 0; l < tailleDemineur; l += 1) {
    for (let c = 0; c < tailleDemineur; c += 1) {
      if (plateauDemineur[l][c].mine) continue;
      let voisins = 0;
      for (let dl = -1; dl <= 1; dl += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          const nl = l + dl;
          const nc = c + dc;
          if (nl >= 0 && nl < tailleDemineur && nc >= 0 && nc < tailleDemineur && plateauDemineur[nl][nc].mine) {
            voisins += 1;
          }
        }
      }
      plateauDemineur[l][c].voisins = voisins;
    }
  }

  minesPlaceesDemineur = true;
}

function rendreCaseDemineur(l, c) {
  const cellule = plateauDemineur[l][c];
  const bouton = grilleDemineur.querySelector(`[data-demineur-l="${l}"][data-demineur-c="${c}"]`);
  if (!bouton) return;

  bouton.className = "demineur-case";
  delete bouton.dataset.voisins;

  if (cellule.revelee) {
    bouton.classList.add("demineur-case--revelee");
    bouton.disabled = true;
    if (cellule.mine) {
      bouton.classList.add("demineur-case--mine");
      bouton.textContent = "✸";
      bouton.setAttribute("aria-label", `Ligne ${l + 1}, colonne ${c + 1}, mine`);
    } else if (cellule.voisins > 0) {
      bouton.dataset.voisins = String(cellule.voisins);
      bouton.textContent = String(cellule.voisins);
      bouton.setAttribute("aria-label", `Ligne ${l + 1}, colonne ${c + 1}, ${cellule.voisins} mines voisines`);
    } else {
      bouton.textContent = "";
      bouton.setAttribute("aria-label", `Ligne ${l + 1}, colonne ${c + 1}, vide`);
    }
    return;
  }

  bouton.disabled = partieDemineurTerminee;
  if (cellule.drapeau) {
    bouton.classList.add("demineur-case--drapeau");
    bouton.textContent = "⚑";
    bouton.setAttribute("aria-label", `Ligne ${l + 1}, colonne ${c + 1}, drapeau`);
  } else {
    bouton.textContent = "";
    bouton.setAttribute("aria-label", `Ligne ${l + 1}, colonne ${c + 1}, cachée`);
  }
}

function revelerZoneDemineur(ligneDepart, colonneDepart) {
  const file = [{ l: ligneDepart, c: colonneDepart }];

  while (file.length > 0) {
    const { l, c } = file.shift();
    const cellule = plateauDemineur[l][c];

    if (cellule.revelee || cellule.drapeau) continue;
    cellule.revelee = true;
    rendreCaseDemineur(l, c);

    if (cellule.voisins === 0 && !cellule.mine) {
      for (let dl = -1; dl <= 1; dl += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          const nl = l + dl;
          const nc = c + dc;
          if (nl >= 0 && nl < tailleDemineur && nc >= 0 && nc < tailleDemineur) {
            if (!plateauDemineur[nl][nc].revelee) {
              file.push({ l: nl, c: nc });
            }
          }
        }
      }
    }
  }
}

function verifierVictoireDemineur() {
  let reveleesSures = 0;
  for (let l = 0; l < tailleDemineur; l += 1) {
    for (let c = 0; c < tailleDemineur; c += 1) {
      if (!plateauDemineur[l][c].mine && plateauDemineur[l][c].revelee) {
        reveleesSures += 1;
      }
    }
  }
  return reveleesSures === tailleDemineur * tailleDemineur - totalMinesDemineur;
}

function basculerDrapeauDemineur(l, c) {
  const cellule = plateauDemineur[l][c];
  if (partieDemineurTerminee || cellule.revelee) return;

  cellule.drapeau = !cellule.drapeau;
  rendreCaseDemineur(l, c);
  majStatutMinesDemineur();
}

function rejouerDemineur() {
  minesPlaceesDemineur = false;
  partieDemineurTerminee = false;
  plateauDemineur = Array.from({ length: tailleDemineur }, function () {
    return Array.from({ length: tailleDemineur }, function () {
      return { mine: false, revelee: false, drapeau: false, voisins: 0 };
    });
  });

  grilleDemineur.innerHTML = "";
  for (let l = 0; l < tailleDemineur; l += 1) {
    for (let c = 0; c < tailleDemineur; c += 1) {
      const bouton = document.createElement("button");
      bouton.type = "button";
      bouton.className = "demineur-case";
      bouton.dataset.demineurL = String(l);
      bouton.dataset.demineurC = String(c);
      bouton.setAttribute("aria-label", `Ligne ${l + 1}, colonne ${c + 1}, cachée`);
      grilleDemineur.append(bouton);
    }
  }

  majStatutMinesDemineur();
}

boutonDrapeauDemineur.addEventListener("click", function () {
  modeDrapeauDemineur = !modeDrapeauDemineur;
  boutonDrapeauDemineur.setAttribute("aria-pressed", String(modeDrapeauDemineur));
  boutonDrapeauDemineur.textContent = modeDrapeauDemineur
    ? "Mode drapeau : Activé"
    : "Mode drapeau : Désactivé";
});

grilleDemineur.addEventListener("contextmenu", function (evenement) {
  const bouton = evenement.target.closest("[data-demineur-l]");
  if (!bouton) return;
  evenement.preventDefault();
  basculerDrapeauDemineur(Number(bouton.dataset.demineurL), Number(bouton.dataset.demineurC));
});

grilleDemineur.addEventListener("click", function (evenement) {
  const bouton = evenement.target.closest("[data-demineur-l]");
  if (!bouton || partieDemineurTerminee) return;

  const l = Number(bouton.dataset.demineurL);
  const c = Number(bouton.dataset.demineurC);

  if (modeDrapeauDemineur) {
    basculerDrapeauDemineur(l, c);
    return;
  }

  const cellule = plateauDemineur[l][c];
  if (cellule.drapeau || cellule.revelee) return;

  if (!minesPlaceesDemineur) {
    placerMinesDemineur(l, c);
  }

  if (cellule.mine) {
    partieDemineurTerminee = true;
    for (let rl = 0; rl < tailleDemineur; rl += 1) {
      for (let rc = 0; rc < tailleDemineur; rc += 1) {
        if (plateauDemineur[rl][rc].mine) {
          plateauDemineur[rl][rc].revelee = true;
        }
        rendreCaseDemineur(rl, rc);
      }
    }
    afficherStatutDemineur("Boom ! Vous avez touché une mine.", "termine");
    return;
  }

  revelerZoneDemineur(l, c);

  if (verifierVictoireDemineur()) {
    partieDemineurTerminee = true;
    for (let rl = 0; rl < tailleDemineur; rl += 1) {
      for (let rc = 0; rc < tailleDemineur; rc += 1) {
        rendreCaseDemineur(rl, rc);
      }
    }
    afficherStatutDemineur("Bravo ! Grille entièrement déminée !", "termine");
  }
});

document.querySelector("[data-demineur-rejouer]").addEventListener("click", rejouerDemineur);

/* ==========
   5. SNAKE
   ========== */
const panneauSnake = document.querySelector('[data-jeu-panel="snake"]');
const canvasSnake = document.querySelector("[data-snake-canvas]");
const ctxSnake = canvasSnake.getContext("2d");
const statutSnake = document.querySelector("[data-snake-statut]");
const legendeSnake = document.querySelector("[data-snake-legende]");
const boutonPauseSnake = document.querySelector("[data-snake-pause]");
const tailleGrilleSnake = 16;
const tailleCaseSnake = canvasSnake.width / tailleGrilleSnake;

let serpent = [];
let directionSnake = { x: 1, y: 0 };
let prochaineDirectionSnake = { x: 1, y: 0 };
let pommeSnake = { x: 10, y: 8 };
let scoreSnake = 0;
let recordSnake = 0;
let snakeEnCours = false;
let snakeEnPause = false;
let snakeTermine = false;
let timerSnake = null;

try {
  recordSnake = Number(localStorage.getItem("snake_record")) || 0;
} catch (e) {
  recordSnake = 0;
}

function majStatutSnake(messageStatut, etat) {
  statutSnake.textContent = messageStatut || `Score : ${scoreSnake} · Record : ${recordSnake}`;
  statutSnake.dataset.joueur = etat || "1";
}

function placerPommeSnake() {
  const libres = [];
  for (let x = 0; x < tailleGrilleSnake; x += 1) {
    for (let y = 0; y < tailleGrilleSnake; y += 1) {
      const occupee = serpent.some(function (seg) { return seg.x === x && seg.y === y; });
      if (!occupee) libres.push({ x: x, y: y });
    }
  }
  if (libres.length > 0) {
    pommeSnake = libres[Math.floor(Math.random() * libres.length)];
  }
}

function dessinerSnake() {
  const styles = getComputedStyle(document.documentElement);
  const fond = styles.getPropertyValue("--fond").trim() || "#0d1110";
  const trait = styles.getPropertyValue("--trait").trim() || "rgba(215, 231, 220, 0.12)";
  const accent = styles.getPropertyValue("--accent").trim() || "#a3e635";
  const cyan = styles.getPropertyValue("--cyan").trim() || "#80d9cb";

  ctxSnake.fillStyle = fond;
  ctxSnake.fillRect(0, 0, canvasSnake.width, canvasSnake.height);

  ctxSnake.strokeStyle = trait;
  ctxSnake.lineWidth = 1;
  for (let i = 1; i < tailleGrilleSnake; i += 1) {
    const pos = i * tailleCaseSnake;
    ctxSnake.beginPath();
    ctxSnake.moveTo(pos, 0);
    ctxSnake.lineTo(pos, canvasSnake.height);
    ctxSnake.stroke();

    ctxSnake.beginPath();
    ctxSnake.moveTo(0, pos);
    ctxSnake.lineTo(canvasSnake.width, pos);
    ctxSnake.stroke();
  }

  // Pomme
  ctxSnake.fillStyle = cyan;
  ctxSnake.beginPath();
  ctxSnake.arc(
    (pommeSnake.x + 0.5) * tailleCaseSnake,
    (pommeSnake.y + 0.5) * tailleCaseSnake,
    tailleCaseSnake * 0.36,
    0,
    Math.PI * 2
  );
  ctxSnake.fill();

  // Serpent
  serpent.forEach(function (segment, index) {
    ctxSnake.fillStyle = accent;
    ctxSnake.globalAlpha = index === 0 ? 1 : Math.max(0.45, 1 - index * 0.03);
    ctxSnake.fillRect(
      segment.x * tailleCaseSnake + 2,
      segment.y * tailleCaseSnake + 2,
      tailleCaseSnake - 4,
      tailleCaseSnake - 4
    );
  });
  ctxSnake.globalAlpha = 1;
}

function avancerSnake() {
  if (!snakeEnCours || snakeEnPause || snakeTermine) return;

  directionSnake = prochaineDirectionSnake;
  const tete = {
    x: serpent[0].x + directionSnake.x,
    y: serpent[0].y + directionSnake.y
  };

  const toucheMur = tete.x < 0 || tete.x >= tailleGrilleSnake || tete.y < 0 || tete.y >= tailleGrilleSnake;
  const mangePomme = tete.x === pommeSnake.x && tete.y === pommeSnake.y;
  const corpsATester = mangePomme ? serpent : serpent.slice(0, -1);
  const toucheCorps = corpsATester.some(function (seg) {
    return seg.x === tete.x && seg.y === tete.y;
  });

  if (toucheMur || toucheCorps) {
    snakeTermine = true;
    snakeEnCours = false;
    clearInterval(timerSnake);
    timerSnake = null;
    majStatutSnake(`Perdu ! Score : ${scoreSnake} · Record : ${recordSnake}`, "termine");
    legendeSnake.textContent = "Cliquez sur Rejouer pour recommencer.";
    return;
  }

  serpent.unshift(tete);
  if (mangePomme) {
    scoreSnake += 1;
    if (scoreSnake > recordSnake) {
      recordSnake = scoreSnake;
      try {
        localStorage.setItem("snake_record", String(recordSnake));
      } catch (e) {
        // Stockage local indisponible
      }
    }
    placerPommeSnake();
    majStatutSnake();
  } else {
    serpent.pop();
  }

  dessinerSnake();
}

function demarrerSnakeSiPret() {
  if (snakeTermine || snakeEnCours) return;
  snakeEnCours = true;
  snakeEnPause = false;
  boutonPauseSnake.textContent = "Pause";
  legendeSnake.textContent = "Flèches ou ZQSD / WASD pour diriger.";
  if (timerSnake !== null) clearInterval(timerSnake);
  timerSnake = setInterval(avancerSnake, 145);
}

function changerDirectionSnake(nomDir) {
  const vecteur = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  }[nomDir];

  if (!vecteur || snakeTermine) return;

  if (!snakeEnCours) {
    if (vecteur.x !== -1) {
      directionSnake = vecteur;
      prochaineDirectionSnake = vecteur;
    }
    demarrerSnakeSiPret();
    return;
  }

  if (snakeEnPause) {
    snakeEnPause = false;
    boutonPauseSnake.textContent = "Pause";
  }

  if (vecteur.x !== -directionSnake.x || vecteur.y !== -directionSnake.y) {
    prochaineDirectionSnake = vecteur;
  }
}

mettreEnPauseSnakeSiActif = function () {
  if (snakeEnCours && !snakeEnPause && !snakeTermine) {
    snakeEnPause = true;
    boutonPauseSnake.textContent = "Reprendre";
    legendeSnake.textContent = "Jeu en pause.";
  }
};

function rejouerSnake() {
  if (timerSnake !== null) {
    clearInterval(timerSnake);
    timerSnake = null;
  }

  serpent = [
    { x: 6, y: 8 },
    { x: 5, y: 8 },
    { x: 4, y: 8 }
  ];
  directionSnake = { x: 1, y: 0 };
  prochaineDirectionSnake = { x: 1, y: 0 };
  scoreSnake = 0;
  snakeEnCours = false;
  snakeEnPause = false;
  snakeTermine = false;
  boutonPauseSnake.textContent = "Pause";
  legendeSnake.textContent = "Appuyez sur une flèche ou un bouton directionnel pour démarrer.";

  placerPommeSnake();
  majStatutSnake();
  dessinerSnake();
}

boutonPauseSnake.addEventListener("click", function () {
  if (snakeTermine) return;
  if (!snakeEnCours) {
    demarrerSnakeSiPret();
    return;
  }
  snakeEnPause = !snakeEnPause;
  boutonPauseSnake.textContent = snakeEnPause ? "Reprendre" : "Pause";
  legendeSnake.textContent = snakeEnPause ? "Jeu en pause." : "Flèches ou ZQSD / WASD pour diriger.";
});

document.querySelectorAll("[data-snake-dir]").forEach(function (bouton) {
  bouton.addEventListener("click", function () {
    changerDirectionSnake(bouton.dataset.snakeDir);
  });
});

document.querySelector("[data-snake-rejouer]").addEventListener("click", rejouerSnake);

// Redessiner le canvas Snake si le thème clair/sombre change
const boutonTheme = document.querySelector("[data-theme-toggle]");
if (boutonTheme) {
  boutonTheme.addEventListener("click", function () {
    requestAnimationFrame(dessinerSnake);
  });
}

/* ===============================
   6. MOTUS TECH (Wordle 5 lettres)
   =============================== */
const motsMotus = [
  "LINUX", "REACT", "PROXY", "SHELL", "CACHE",
  "STACK", "FETCH", "ASYNC", "PIXEL", "CLONE",
  "ROUTE", "TOKEN", "HTTPS", "QUERY", "PATCH",
  "BUILD", "DEBUG", "FRAME", "INPUT", "NODES",
  "LOGIN", "ARRAY", "CLASS", "NGINX", "REDIS",
  "REGEX", "BYTES", "PORTS", "EVENT", "STATE"
];
const rangeesClavierMotus = [
  ["A", "Z", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["Q", "S", "D", "F", "G", "H", "J", "K", "L", "M"],
  ["ENTRÉE", "W", "X", "C", "V", "B", "N", "EFFACER"]
];
const panneauMotus = document.querySelector('[data-jeu-panel="motus"]');
const grilleMotus = document.querySelector("[data-motus-grille]");
const clavierMotus = document.querySelector("[data-motus-clavier]");
const statutMotus = document.querySelector("[data-motus-statut]");
let motCibleMotus = "";
let ligneMotus = 0;
let saisieMotus = "";
let partieMotusTerminee = false;
let etatsTouchesMotus = {};

function afficherStatutMotus(message, etat) {
  statutMotus.textContent = message;
  statutMotus.dataset.joueur = etat || "1";
}

function construireGrilleMotus() {
  grilleMotus.innerHTML = "";
  for (let l = 0; l < 6; l += 1) {
    const rangee = document.createElement("div");
    rangee.className = "motus-rangee";
    for (let c = 0; c < 5; c += 1) {
      const tuile = document.createElement("div");
      tuile.className = "motus-tuile";
      tuile.dataset.motusL = String(l);
      tuile.dataset.motusC = String(c);
      rangee.append(tuile);
    }
    grilleMotus.append(rangee);
  }
}

function construireClavierMotus() {
  clavierMotus.innerHTML = "";
  rangeesClavierMotus.forEach(function (rangee) {
    const divRangee = document.createElement("div");
    divRangee.className = "motus-clavier-rangee";

    rangee.forEach(function (touche) {
      const bouton = document.createElement("button");
      bouton.type = "button";
      bouton.className = "motus-touche";
      if (touche === "ENTRÉE" || touche === "EFFACER") {
        bouton.classList.add("motus-touche--large");
      }
      bouton.dataset.motusTouche = touche;
      bouton.textContent = touche === "EFFACER" ? "⌫" : touche;
      bouton.setAttribute("aria-label", touche);
      divRangee.append(bouton);
    });

    clavierMotus.append(divRangee);
  });
}

function majLigneCouranteMotus() {
  for (let c = 0; c < 5; c += 1) {
    const tuile = grilleMotus.querySelector(`[data-motus-l="${ligneMotus}"][data-motus-c="${c}"]`);
    const lettre = saisieMotus[c] || "";
    tuile.textContent = lettre;
    tuile.classList.toggle("motus-tuile--remplie", Boolean(lettre));
  }
}

function majEtatToucheMotus(lettre, nouvelEtat) {
  const priorite = { absent: 1, present: 2, correct: 3 };
  const ancienEtat = etatsTouchesMotus[lettre];
  if (ancienEtat && priorite[ancienEtat] >= priorite[nouvelEtat]) {
    return;
  }

  etatsTouchesMotus[lettre] = nouvelEtat;
  const bouton = clavierMotus.querySelector(`[data-motus-touche="${lettre}"]`);
  if (bouton) {
    bouton.classList.remove("motus-etat--absent", "motus-etat--present", "motus-etat--correct");
    bouton.classList.add(`motus-etat--${nouvelEtat}`);
  }
}

function validerMotMotus() {
  if (saisieMotus.length < 5) {
    afficherStatutMotus("Entrez 5 lettres avant de valider.", "1");
    return;
  }

  const cibles = motCibleMotus.split("");
  const essai = saisieMotus.split("");
  const resultats = Array(5).fill("absent");

  for (let i = 0; i < 5; i += 1) {
    if (essai[i] === cibles[i]) {
      resultats[i] = "correct";
      cibles[i] = null;
    }
  }

  for (let i = 0; i < 5; i += 1) {
    if (resultats[i] !== "correct") {
      const idx = cibles.indexOf(essai[i]);
      if (idx !== -1) {
        resultats[i] = "present";
        cibles[idx] = null;
      }
    }
  }

  for (let c = 0; c < 5; c += 1) {
    const tuile = grilleMotus.querySelector(`[data-motus-l="${ligneMotus}"][data-motus-c="${c}"]`);
    tuile.classList.add(`motus-etat--${resultats[c]}`);
    majEtatToucheMotus(essai[c], resultats[c]);
  }

  if (saisieMotus === motCibleMotus) {
    partieMotusTerminee = true;
    afficherStatutMotus(`Bravo ! Mot trouvé en ${ligneMotus + 1} essai(s) : ${motCibleMotus}`, "termine");
    return;
  }

  ligneMotus += 1;
  saisieMotus = "";

  if (ligneMotus >= 6) {
    partieMotusTerminee = true;
    afficherStatutMotus(`Perdu ! Le mot était : ${motCibleMotus}`, "termine");
    return;
  }

  afficherStatutMotus(`Essai ${ligneMotus + 1} / 6`, "1");
}

function traiterToucheMotus(touche) {
  if (partieMotusTerminee) return;

  if (touche === "EFFACER" || touche === "BACKSPACE") {
    if (saisieMotus.length > 0) {
      saisieMotus = saisieMotus.slice(0, -1);
      majLigneCouranteMotus();
    }
    return;
  }

  if (touche === "ENTRÉE" || touche === "ENTER") {
    validerMotMotus();
    return;
  }

  if (/^[A-Z]$/.test(touche) && saisieMotus.length < 5) {
    saisieMotus += touche;
    majLigneCouranteMotus();
  }
}

function rejouerMotus() {
  motCibleMotus = motsMotus[Math.floor(Math.random() * motsMotus.length)];
  ligneMotus = 0;
  saisieMotus = "";
  partieMotusTerminee = false;
  etatsTouchesMotus = {};
  construireGrilleMotus();
  construireClavierMotus();
  afficherStatutMotus("Essai 1 / 6", "1");
}

clavierMotus.addEventListener("click", function (evenement) {
  const bouton = evenement.target.closest("[data-motus-touche]");
  if (!bouton) return;
  traiterToucheMotus(bouton.dataset.motusTouche);
});

document.querySelector("[data-motus-rejouer]").addEventListener("click", rejouerMotus);

/* =======================================
   CLAVIER GLOBAL (Snake + Motus actifs)
   ======================================= */
document.addEventListener("keydown", function (evenement) {
  if (evenement.ctrlKey || evenement.metaKey || evenement.altKey) {
    return;
  }

  if (!panneauSnake.hidden) {
    const mapTouchesSnake = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right",
      z: "up",
      Z: "up",
      w: "up",
      W: "up",
      s: "down",
      S: "down",
      q: "left",
      Q: "left",
      a: "left",
      A: "left",
      d: "right",
      D: "right"
    };

    if (mapTouchesSnake[evenement.key]) {
      evenement.preventDefault();
      changerDirectionSnake(mapTouchesSnake[evenement.key]);
      return;
    }
  }

  if (!panneauMotus.hidden) {
    if (evenement.key === "Backspace") {
      evenement.preventDefault();
      traiterToucheMotus("EFFACER");
    } else if (evenement.key === "Enter") {
      evenement.preventDefault();
      traiterToucheMotus("ENTRÉE");
    } else if (/^[a-zA-Z]$/.test(evenement.key)) {
      traiterToucheMotus(evenement.key.toUpperCase());
    }
  }
});

creerGrillePuissance();
rejouerMorpion();
rejouerPuissance();
rejouerMemory();
rejouerDemineur();
rejouerSnake();
rejouerMotus();
