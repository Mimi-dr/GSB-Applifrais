// routes/index.js — le sommaire de l'API. Tout ce qui est ici vit sous /api/v1 (voir app.js).

const router = require("express").Router();

router.use("/auth", require("./auth.routes"));      // /api/v1/auth/login, /api/v1/auth/me
router.use("/fiches", require("./fiches.routes"));  // /api/v1/fiches/...
router.use("/stats", require("./stats.routes"));    // /api/v1/stats/...
router.use("/bareme", require("./bareme.routes"));  // /api/v1/bareme

module.exports = router;
