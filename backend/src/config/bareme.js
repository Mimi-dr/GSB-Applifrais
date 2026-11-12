// config/bareme.js — le barème en mémoire, chargé depuis la collection typesFrais (chapitre 1.4).
//
// Pourquoi ce fichier ? Le "virtual total" de la fiche (chapitre 1.6) est calculé à CHAQUE lecture,
// de façon synchrone : il ne peut pas aller interroger la base à chaque fois (trop lent).
// On charge donc le barème UNE fois au démarrage dans un petit objet { KM: 0.62, ... }.
// La source de vérité reste la collection typesFrais : ce fichier n'en est qu'une copie rapide.

const TypeFrais = require("../models/typeFrais.model");

// Valeurs de secours, utilisées tant que la base n'a pas été lue (ou si elle est vide).
// Ce sont les tarifs du jeu de test officiel GSB.
const DEFAUT = { KM: 0.62, EF: 110, NUI: 80, REP: 25 };

// "let" car on remplacera son contenu au chargement. On part d'une COPIE des valeurs par défaut.
let tarifs = { ...DEFAUT };

// Lit les types de frais ACTIFS en base et met à jour la copie en mémoire.
async function charger() {
  const types = await TypeFrais.find({ actif: true });  // seuls les tarifs en vigueur
  for (const t of types) tarifs[t.code] = t.montant;    // ex. tarifs["KM"] = 0.62
  console.log("Barème chargé :", tarifs);
}

// Renvoie le prix unitaire d'un code ("KM" → 0.62). "??" : si le code est inconnu, 0.
function montant(code) {
  return tarifs[code] ?? 0;
}

module.exports = { charger, montant, DEFAUT };
