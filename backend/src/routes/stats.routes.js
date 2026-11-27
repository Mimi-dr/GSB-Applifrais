// routes/stats.routes.js — montées sous /api/v1/stats.

const router = require("express").Router();
const ctrl = require("../controllers/stats.controller");
const { requireAuth, requireRole } = require("../middlewares/auth");

router.use(requireAuth);  // toutes les routes stats exigent d'être connecté

// L'écran "Statistiques" : visiteur ET comptable. Le contrôleur restreint le visiteur à SES fiches.
router.get("/tableau-de-bord", ctrl.tableauDeBord);

// Les agrégations sur l'ensemble des fiches : comptable uniquement.
router.get("/par-type", requireRole("comptable"), ctrl.parType);
router.get("/par-mois", requireRole("comptable"), ctrl.parMois);

module.exports = router;
