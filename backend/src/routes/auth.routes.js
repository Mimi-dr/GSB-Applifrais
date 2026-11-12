// routes/auth.routes.js — montées sous /api/v1/auth (chapitre 3.8).

const router = require("express").Router();   // un "mini-routeur" qu'on branchera dans routes/index.js
const rateLimit = require("express-rate-limit");
const ctrl = require("../controllers/auth.controller");
const { requireAuth } = require("../middlewares/auth");

// Anti brute-force (chapitre 3.4) : 5 essais RATÉS par 15 minutes et par adresse IP, puis 429.
const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,        // la fenêtre : 15 min en millisecondes
  limit: 5,                         // 5 tentatives maximum dans la fenêtre
  skipSuccessfulRequests: true,     // on ne compte que les ÉCHECS : on vise l'attaquant, pas l'étourdi
  standardHeaders: "draft-8",       // renvoie l'en-tête RateLimit (combien d'essais restent)
  legacyHeaders: false,
  message: { error: "Trop de tentatives, réessaie dans 15 minutes" },  // corps de la réponse 429
});

router.post("/login", limiteLogin, ctrl.login);  // public (pas encore de jeton), mais ralenti
router.get("/me", requireAuth, ctrl.moi);        // exige un jeton valide

module.exports = router;
