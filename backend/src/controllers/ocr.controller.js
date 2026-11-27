// controllers/ocr.controller.js — scanner un reçu et revoir un reçu (chapitres 7.6 et 7.7).
// Principe "human in the loop" : la machine PROPOSE, l'humain VALIDE.
// /analyse n'enregistre rien en base ; c'est POST /lignes (après vérification) qui enregistre.

const Tesseract = require("tesseract.js");
const Fiche = require("../models/fiche.model");
const { televerser, lienTemporaire } = require("../services/stockage");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");
const assertId = require("../utils/assertId");

// Le montant = le plus grand nombre du type "25,00" ou "25.00" trouvé sur le ticket (souvent le TOTAL).
function extraireMontant(texte) {
  // \d+ = des chiffres ; [.,] = un point ou une virgule ; \d{2} = deux chiffres ; g = toutes les occurrences.
  const m = texte.match(/\d+[.,]\d{2}/g);
  // On remplace la virgule par un point pour que parseFloat comprenne, puis on prend le maximum.
  return m ? Math.max(...m.map((s) => parseFloat(s.replace(",", ".")))) : null;
}

// La date = la première date "12/06/2026" (ou 12-06-2026, 12.06.26) du ticket, renvoyée en "2026-06-12".
function extraireDate(texte) {
  const m = texte.match(/\b(\d{2})[/.-](\d{2})[/.-](\d{2}|\d{4})\b/);
  if (!m) return null;
  const [, jour, mois, an] = m;                       // on ignore m[0] (le texte entier trouvé)
  const annee = an.length === 2 ? `20${an}` : an;     // "26" → "2026"
  const iso = `${annee}-${mois}-${jour}`;
  // On vérifie que c'est une vraie date (pas le 45/13) avant de la proposer.
  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

// POST /fiches/:id/analyse (champ fichier "recu") → { proposition, confiance }
exports.analyser = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError("Aucune image reçue", 400);  // multer a rangé le fichier dans req.file
  assertId(req.params.id);
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  if (String(fiche.visiteur) !== req.user.id) throw new AppError("Accès refusé", 403);  // anti-IDOR
  if (fiche.etat !== "CR") throw new AppError("Fiche non modifiable", 409);
  res.json(await lireRecu(req.file));
});

// POST /fiches/analyse (champ fichier "recu") → { proposition, confiance }
// Depuis l'écran de création : la fiche n'existe pas encore. La ligne (avec la clé du reçu)
// sera enregistrée par POST /fiches/:id/lignes juste après la création de la fiche.
exports.analyserSansFiche = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError("Aucune image reçue", 400);
  res.json(await lireRecu(req.file));
});

// Le cœur du scan, commun aux deux routes. Rien n'est enregistré en base.
async function lireRecu(fichier) {
  // 1. On range la photo dans S3 → on récupère sa clé.
  const cle = await televerser(fichier.buffer, fichier.mimetype);
  // 2. On lit le texte de l'image en français ("fra"). data.text = le texte, data.confidence = 0 à 100.
  const { data } = await Tesseract.recognize(fichier.buffer, "fra");
  // 3. On PROPOSE. Le front affichera vert (sûr) ou orange (à vérifier).
  return {
    proposition: {
      montant: extraireMontant(data.text),
      date: extraireDate(data.text),
      justificatif: cle,
    },
    confiance: Math.round(data.confidence),
  };
}

// GET /fiches/:id/justificatif?cle=... → { url } : un lien signé valable 5 minutes.
exports.justificatif = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  // Garde-fou n°1 : c'est TA fiche, ou tu es comptable.
  const aLeDroit = String(fiche.visiteur) === req.user.id || req.user.role === "comptable";
  if (!aLeDroit) throw new AppError("Accès refusé", 403);
  // Garde-fou n°2 : la clé demandée appartient bien à CETTE fiche.
  // Sans ça, on pourrait demander la clé d'un reçu d'un autre visiteur via sa propre fiche.
  const cle = req.query.cle;
  if (typeof cle !== "string" || !fiche.lignesHorsForfait.some((l) => l.justificatif === cle))
    throw new AppError("Justificatif introuvable", 404);
  res.json({ url: await lienTemporaire(cle) });
});
