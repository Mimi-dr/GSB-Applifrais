// utils/asyncHandler.js — évite d'écrire try/catch dans chaque contrôleur (chapitre 2.6).
//
// Problème : avec Express 4, si une fonction "async" lance une erreur, Express ne la voit pas
// (la promesse rejetée est perdue, la requête reste bloquée).
// Solution : on "enveloppe" le contrôleur. Si sa promesse échoue, .catch(next) envoie l'erreur
// au gestionnaire central (errorHandler.js), qui répond proprement en JSON.

// fn = le contrôleur. On renvoie une NOUVELLE fonction (req, res, next) qu'Express appellera.
module.exports = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
