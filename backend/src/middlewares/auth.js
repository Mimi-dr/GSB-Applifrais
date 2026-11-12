// middlewares/auth.js — "qui es-tu ?" (requireAuth) puis "as-tu le droit ?" (requireRole).
// Chapitres 3.6 et 4.4.
//
// Un middleware est une fonction (req, res, next) placée AVANT le contrôleur.
// Il peut arrêter la requête (en passant une erreur à next) ou la laisser continuer (next()).

const jwt = require("jsonwebtoken");
const AppError = require("../utils/AppError");

// requireAuth : vérifie le jeton JWT envoyé dans l'en-tête "Authorization: Bearer <jeton>".
function requireAuth(req, res, next) {
  // On récupère l'en-tête ("" s'il est absent) et on enlève le préfixe "Bearer ".
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  // Pas de jeton → 401 : "je ne sais pas qui tu es".
  if (!token) return next(new AppError("Authentification requise", 401));
  try {
    // jwt.verify RECALCULE la signature avec le secret du serveur.
    // Jeton bricolé (ex. role changé sur jwt.io) ou expiré → exception → catch → 401.
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // On range l'identité dans req.user : le contrôleur saura qui appelle, sans relire la base.
    req.user = { id: payload.sub, role: payload.role };
    next();  // on passe au maillon suivant de la chaîne
  } catch {
    next(new AppError("Jeton invalide ou expiré", 401));
  }
}

// requireRole("comptable") FABRIQUE un middleware qui n'accepte que ces rôles.
// "...roles" permet d'en passer plusieurs : requireRole("visiteur", "comptable").
function requireRole(...roles) {
  return (req, res, next) => {
    // Connecté mais mauvais rôle → 403 : "je sais qui tu es, mais tu n'as pas le droit".
    if (!roles.includes(req.user?.role)) return next(new AppError("Accès refusé", 403));
    next();
  };
}

module.exports = { requireAuth, requireRole };
