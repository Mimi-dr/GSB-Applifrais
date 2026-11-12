// routes/stats.routes.js — montées sous /api/v1/stats. Tableaux de bord : comptable uniquement.

const router = require("express").Router();
const ctrl = require("../controllers/stats.controller");
const { requireAuth, requireRole } = require("../middlewares/auth");

router.use(requireAuth, requireRole("comptable"));  // les deux contrôles pour toutes les routes stats

router.get("/par-type", ctrl.parType);
router.get("/par-mois", ctrl.parMois);

module.exports = router;
