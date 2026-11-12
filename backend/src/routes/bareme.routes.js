// routes/bareme.routes.js — montée sous /api/v1/bareme.
// Le front a besoin des libellés et des prix pour afficher l'écran de saisie et un total estimé.
// Il les lit ICI : la collection typesFrais reste la source unique (pas de barème recopié en dur).

const router = require("express").Router();
const TypeFrais = require("../models/typeFrais.model");
const asyncHandler = require("../utils/asyncHandler");
const { requireAuth } = require("../middlewares/auth");

router.get("/", requireAuth, asyncHandler(async (req, res) => {
  // Seulement les tarifs en vigueur, triés par code, sans les champs techniques.
  const types = await TypeFrais.find({ actif: true })
    .select("code libelle montant unite")
    .sort({ code: 1 });
  res.json(types);
}));

module.exports = router;
