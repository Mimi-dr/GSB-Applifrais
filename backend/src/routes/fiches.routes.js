// routes/fiches.routes.js — montées sous /api/v1/fiches (chapitre 4.5).
// Ce fichier est la POLITIQUE D'ACCÈS de l'appli, lisible d'un coup d'œil :
// qui a le droit de faire quoi est déclaré ici, côté serveur.

const router = require("express").Router();
const ctrl = require("../controllers/fiches.controller");
const ocr = require("../controllers/ocr.controller");
const upload = require("../middlewares/upload");
const { requireAuth, requireRole } = require("../middlewares/auth");

// Toutes les routes ci-dessous exigent d'être connecté (jeton valide).
router.use(requireAuth);

// Lecture : visiteur et comptable (le contrôleur filtre selon le rôle et la propriété).
router.get("/", ctrl.lister);
router.get("/:id", ctrl.lire);
router.get("/:id/justificatif", ocr.justificatif);

// Saisie : réservée au VISITEUR (le comptable ne saisit jamais à la place d'un visiteur).
router.post("/", requireRole("visiteur"), ctrl.creer);
// Scanner un reçu AVANT que la fiche existe (écran de création) : propose, n'enregistre rien.
router.post("/analyse", requireRole("visiteur"), upload.single("recu"), ocr.analyserSansFiche);
router.put("/:id/forfait", requireRole("visiteur"), ctrl.majForfait);
router.post("/:id/lignes", requireRole("visiteur"), ctrl.ajouterLigne);
router.delete("/:id/lignes/:ligneId", requireRole("visiteur"), ctrl.supprimerLigne);
// upload.single("recu") : multer lit UN fichier envoyé dans le champ nommé "recu".
router.post("/:id/analyse", requireRole("visiteur"), upload.single("recu"), ocr.analyser);
router.put("/:id/cloturer", requireRole("visiteur"), ctrl.cloturer);
router.delete("/:id", requireRole("visiteur"), ctrl.supprimer);  // seulement si la fiche est encore en CR

// Contrôle et paiement : réservés au COMPTABLE (un visiteur ne valide jamais ses propres frais).
router.put("/:id/valider", requireRole("comptable"), ctrl.valider);
router.put("/:id/payer", requireRole("comptable"), ctrl.payer);
router.put("/:id/rembourser", requireRole("comptable"), ctrl.rembourser);

module.exports = router;
