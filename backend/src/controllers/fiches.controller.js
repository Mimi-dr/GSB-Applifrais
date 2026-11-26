// controllers/fiches.controller.js — le CRUD des fiches et leur cycle de vie (chapitre 4).
//
// Chaque contrôleur qui ÉCRIT suit le même motif de défenses (chapitre 4.2) :
//   ① l'id est-il valide ?          → 400
//   ② la fiche existe-t-elle ?      → 404
//   ③ est-ce bien SA fiche ?        → 403  (anti-IDOR)
//   ④ l'état permet-il l'action ?   → 409
// puis on agit, on HISTORISE (qui, quand), on sauvegarde, on renvoie la fiche à jour.

const Fiche = require("../models/fiche.model");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");
const assertId = require("../utils/assertId");
const { effacer } = require("../services/stockage");
const {
  creerFicheSchema, ligneHorsForfaitSchema, forfaitSchema,
} = require("../validators/schemas");

// populate() "rapproche" les documents référencés (le JOIN de Mongoose).
// On ne ramène que nom + prénom : jamais l'email ni le hash.
const PEUPLER = [
  { path: "visiteur", select: "nom prenom" },
  { path: "historiqueEtats.par", select: "nom prenom" },  // l'auteur de chaque changement d'état
];

// Charge une fiche par son id, ou lance 400 / 404.
async function trouverFiche(id) {
  assertId(id);                                            // ①
  const fiche = await Fiche.findById(id);
  if (!fiche) throw new AppError("Fiche introuvable", 404); // ②
  return fiche;
}

// ③ Contrôle de propriété. fiche.visiteur est un ObjectId : String() pour comparer à req.user.id.
function verifierProprietaire(fiche, user) {
  if (String(fiche.visiteur) !== user.id) throw new AppError("Accès refusé", 403);
}

// ④ Garde d'état : l'action n'est permise que depuis l'état attendu.
function verifierEtat(fiche, attendu, message) {
  if (fiche.etat !== attendu) throw new AppError(message, 409);
}

// Sauvegarde puis renvoie la fiche peuplée (pour que le front affiche le nom du visiteur).
async function sauverEtRepondre(fiche, res, status = 200) {
  await fiche.save();
  await fiche.populate(PEUPLER);
  res.status(status).json(fiche);
}

// GET /fiches — visiteur : SES fiches ; comptable : toutes.
exports.lister = asyncHandler(async (req, res) => {
  // Le filtre est décidé par le SERVEUR selon le rôle du jeton, jamais par un paramètre du client.
  const filtre = req.user.role === "comptable" ? {} : { visiteur: req.user.id };
  // Le comptable peut demander ?etat=CL (utilise l'index { etat: 1 }).
  if (req.user.role === "comptable" && ["CR", "CL", "VA", "MP", "RB"].includes(req.query.etat))
    filtre.etat = req.query.etat;
  const fiches = await Fiche.find(filtre)
    .populate("visiteur", "nom prenom")
    .sort({ mois: -1 });  // -1 = du plus récent au plus ancien
  res.json(fiches);
});

// GET /fiches/:id — lecture avec contrôle de propriété (anti-IDOR).
exports.lire = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const fiche = await Fiche.findById(req.params.id).populate(PEUPLER);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  // Après populate, fiche.visiteur est un objet : on compare son _id.
  // Le comptable a le droit de tout lire ; un visiteur, seulement les siennes.
  if (req.user.role !== "comptable" && String(fiche.visiteur?._id) !== req.user.id)
    throw new AppError("Accès refusé", 403);
  res.json(fiche);
});

// POST /fiches — le visiteur crée SA fiche du mois.
exports.creer = asyncHandler(async (req, res) => {
  const { mois } = creerFicheSchema.parse(req.body);
  // visiteur = req.user.id (issu du jeton) : impossible de créer une fiche au nom d'un autre.
  const fiche = new Fiche({
    visiteur: req.user.id,
    mois,
    etat: "CR",
    // On démarre avec les 4 forfaits à 0 : l'écran de saisie a ses champs prêts.
    lignesForfait: ["KM", "EF", "NUI", "REP"].map((codeType) => ({ codeType, quantite: 0 })),
    historiqueEtats: [{ etat: "CR", par: req.user.id }],
  });
  // Si une fiche existe déjà pour ce mois, l'index unique déclenche l'erreur 11000 → 409.
  await sauverEtRepondre(fiche, res, 201);  // 201 = "Créé"
});

// PUT /fiches/:id/forfait — enregistrer les quantités forfaitisées.
exports.majForfait = asyncHandler(async (req, res) => {
  const { lignesForfait } = forfaitSchema.parse(req.body);
  const fiche = await trouverFiche(req.params.id);
  verifierProprietaire(fiche, req.user);
  verifierEtat(fiche, "CR", "Fiche non modifiable");
  fiche.lignesForfait = lignesForfait;  // on remplace le tableau (PUT = remplacer → idempotent)
  await sauverEtRepondre(fiche, res);
});

// POST /fiches/:id/lignes — ajouter un frais hors forfait.
exports.ajouterLigne = asyncHandler(async (req, res) => {
  const ligne = ligneHorsForfaitSchema.parse(req.body);  // validé AVANT de toucher la base
  const fiche = await trouverFiche(req.params.id);
  verifierProprietaire(fiche, req.user);
  verifierEtat(fiche, "CR", "Fiche non modifiable");
  fiche.lignesHorsForfait.push(ligne);  // on ajoute dans le tableau embarqué
  await sauverEtRepondre(fiche, res, 201);
});

// DELETE /fiches/:id/lignes/:ligneId — retirer un frais hors forfait (d'où son _id gardé).
exports.supprimerLigne = asyncHandler(async (req, res) => {
  assertId(req.params.ligneId);
  const fiche = await trouverFiche(req.params.id);
  verifierProprietaire(fiche, req.user);
  verifierEtat(fiche, "CR", "Fiche non modifiable");
  // .id() retrouve un sous-document par son _id dans le tableau embarqué.
  const ligne = fiche.lignesHorsForfait.id(req.params.ligneId);
  if (!ligne) throw new AppError("Ligne introuvable", 404);
  ligne.deleteOne();  // la retire du tableau (effectif au save)
  await sauverEtRepondre(fiche, res);
});

// DELETE /fiches/:id — le visiteur supprime SA fiche, tant qu'elle n'est pas clôturée (état CR).
// Une fois clôturée, la fiche entre dans le circuit comptable : elle ne peut plus disparaître.
exports.supprimer = asyncHandler(async (req, res) => {
  const fiche = await trouverFiche(req.params.id);
  verifierProprietaire(fiche, req.user);
  verifierEtat(fiche, "CR", "Seule une fiche non clôturée peut être supprimée");
  // On note les clés des reçus AVANT de supprimer la fiche (après, on ne les connaît plus).
  const recus = fiche.lignesHorsForfait.map((l) => l.justificatif).filter(Boolean);
  await fiche.deleteOne();
  // Puis on efface les reçus du stockage. La fiche est déjà supprimée : un échec ici ne doit pas
  // faire croire au visiteur que la suppression a raté. On le journalise pour nettoyer à la main.
  try {
    const restants = await effacer(recus);
    if (restants.length) console.error("Reçus non effacés du stockage :", restants);
  } catch (err) {
    console.error("Effacement des reçus impossible :", err.message, recus);
  }
  res.status(204).end();  // 204 = "Supprimé, rien à renvoyer"
});

// PUT /fiches/:id/cloturer — le visiteur clôture (CR → CL). Il ne pourra plus modifier.
exports.cloturer = asyncHandler(async (req, res) => {
  const fiche = await trouverFiche(req.params.id);
  verifierProprietaire(fiche, req.user);
  verifierEtat(fiche, "CR", "Seule une fiche créée peut être clôturée");
  fiche.etat = "CL";
  fiche.historiqueEtats.push({ etat: "CL", par: req.user.id });  // traçabilité : qui, quand
  await sauverEtRepondre(fiche, res);
});

// Fabrique un contrôleur de transition pour le COMPTABLE (valider, payer, rembourser).
// Pas de contrôle de propriété ici : le comptable traite les fiches de TOUS les visiteurs.
// La protection est le requireRole("comptable") déclaré dans la route.
function transitionComptable(depuis, vers, message) {
  return asyncHandler(async (req, res) => {
    const fiche = await trouverFiche(req.params.id);
    verifierEtat(fiche, depuis, message);
    fiche.etat = vers;
    fiche.historiqueEtats.push({ etat: vers, par: req.user.id });
    await sauverEtRepondre(fiche, res);
  });
}

// PUT /fiches/:id/valider     — CL → VA
exports.valider = transitionComptable("CL", "VA", "Seule une fiche clôturée peut être validée");
// PUT /fiches/:id/payer       — VA → MP
exports.payer = transitionComptable("VA", "MP", "Seule une fiche validée peut être mise en paiement");
// PUT /fiches/:id/rembourser  — MP → RB
exports.rembourser = transitionComptable("MP", "RB", "Seule une fiche mise en paiement peut être remboursée");
