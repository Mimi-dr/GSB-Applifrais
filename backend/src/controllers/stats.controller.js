// controllers/stats.controller.js — les tableaux de bord du comptable (chapitre 5).
// Un pipeline d'agrégation = une chaîne de montage : chaque étape transforme les documents
// et passe le résultat à la suivante. C'est l'équivalent documentaire de JOIN + GROUP BY.

const Fiche = require("../models/fiche.model");
const TypeFrais = require("../models/typeFrais.model");
const bareme = require("../config/bareme");
const asyncHandler = require("../utils/asyncHandler");

// Les états "validés et au-delà" : seuls ces montants sont réellement dus.
const ETATS_VALIDES = ["VA", "MP", "RB"];

// GET /stats/par-type — combien a-t-on remboursé par type de frais forfaitisé ?
exports.parType = asyncHandler(async (req, res) => {
  const data = await Fiche.aggregate([
    // ① $match = le WHERE : on filtre EN PREMIER (moins de documents pour la suite = plus rapide).
    { $match: { etat: { $in: ETATS_VALIDES } } },
    // ② $unwind "déplie" le tableau : une fiche à 4 lignes devient 4 documents, un par ligne.
    { $unwind: "$lignesForfait" },
    // ③ $lookup = le JOIN : on va chercher dans typesFrais la ligne dont le code correspond.
    {
      $lookup: {
        from: "typesFrais",                      // la collection jointe
        localField: "lignesForfait.codeType",    // le champ de notre côté
        foreignField: "code",                    // le champ de leur côté
        as: "type",                              // le résultat est rangé dans un tableau "type"
      },
    },
    // $lookup produit un TABLEAU ; on le déplie pour avoir un seul objet "type".
    { $unwind: "$type" },
    // On ne garde que le tarif actif (si un ancien tarif est conservé pour l'historique).
    { $match: { "type.actif": true } },
    // ④ $group = le GROUP BY : on regroupe par libellé et on somme quantité × prix unitaire.
    {
      $group: {
        _id: "$type.libelle",
        total: { $sum: { $multiply: ["$lignesForfait.quantite", "$type.montant"] } },
      },
    },
    // On arrondit au centime pour un affichage propre.
    { $project: { total: { $round: ["$total", 2] } } },
    // ⑤ $sort : du plus gros au plus petit.
    { $sort: { total: -1 } },
  ]);
  res.json(data);
});

// GET /stats/par-mois — total hors forfait et nombre de fiches validées, par mois.
// Un 2ᵉ exemple de pipeline (piste pour le Livrable 7).
exports.parMois = asyncHandler(async (req, res) => {
  const data = await Fiche.aggregate([
    { $match: { etat: { $in: ETATS_VALIDES } } },
    {
      $group: {
        _id: "$mois",
        fiches: { $sum: 1 },                             // compte les fiches
        horsForfait: { $sum: { $sum: "$lignesHorsForfait.montant" } },  // somme des montants du tableau
      },
    },
    { $sort: { _id: -1 } },
  ]);
  res.json(data);
});

// ---------------------------------------------------------------------------------------------
// GET /stats/tableau-de-bord — l'écran "Statistiques", pour les DEUX rôles.
//   comptable → toutes les fiches de tous les visiteurs ;
//   visiteur  → uniquement SES fiches.
// Comme pour GET /fiches, le périmètre est décidé par le SERVEUR selon le jeton, jamais par le client.
//
// Ici on lit les fiches puis on calcule en JavaScript (et non par $group) : les montants
// forfaitisés utilisent le MÊME barème que le champ virtuel "total" de la fiche,
// donc les chiffres du tableau de bord sont identiques à ceux de la liste, au centime près.
// ---------------------------------------------------------------------------------------------

const arrondi = (n) => Math.round(n * 100) / 100;

// Les 12 derniers mois, du plus ancien au mois en cours : ["2025-12", …, "2026-11"].
function douzeDerniersMois() {
  const d = new Date();
  const mois = [];
  for (let i = 11; i >= 0; i--) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    mois.push(`${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`);
  }
  return mois;
}

exports.tableauDeBord = asyncHandler(async (req, res) => {
  const estComptable = req.user.role === "comptable";
  const filtre = estComptable ? {} : { visiteur: req.user.id };
  const [fiches, types] = await Promise.all([
    Fiche.find(filtre).populate("visiteur", "nom prenom"),
    TypeFrais.find({ actif: true }).select("code libelle").sort({ code: 1 }),
  ]);

  // Des "compteurs" vides, remplis en un seul passage sur les fiches.
  const mois = douzeDerniersMois();
  const parMois = Object.fromEntries(mois.map((m) => [m, { mois: m, forfait: 0, horsForfait: 0 }]));
  const parType = Object.fromEntries(types.map((t) => [t.code, { code: t.code, libelle: t.libelle, total: 0 }]));
  parType.HF = { code: "HF", libelle: "Hors forfait", total: 0 };
  const parEtat = Object.fromEntries(["CR", "CL", "VA", "MP", "RB"].map((e) => [e, { etat: e, fiches: 0, total: 0 }]));
  const parVisiteur = {};
  let totalDeclare = 0;
  let totalValide = 0;

  for (const f of fiches) {
    // Le détail forfait / hors forfait de CETTE fiche.
    let forfait = 0;
    for (const l of f.lignesForfait) {
      const montant = l.quantite * bareme.montant(l.codeType);
      forfait += montant;
      if (parType[l.codeType]) parType[l.codeType].total += montant;
    }
    const horsForfait = f.lignesHorsForfait.reduce((s, l) => s + l.montant, 0);
    parType.HF.total += horsForfait;
    const total = forfait + horsForfait;

    totalDeclare += total;
    if (ETATS_VALIDES.includes(f.etat)) totalValide += total;
    parEtat[f.etat].fiches += 1;
    parEtat[f.etat].total += total;
    if (parMois[f.mois]) {  // seules les fiches des 12 derniers mois vont dans la courbe
      parMois[f.mois].forfait += forfait;
      parMois[f.mois].horsForfait += horsForfait;
    }
    if (estComptable && f.visiteur) {
      const id = String(f.visiteur._id);
      parVisiteur[id] ??= { nom: `${f.visiteur.prenom} ${f.visiteur.nom}`, fiches: 0, total: 0 };
      parVisiteur[id].fiches += 1;
      parVisiteur[id].total += total;
    }
  }

  res.json({
    perimetre: estComptable ? "tous" : "moi",
    kpi: {
      fiches: fiches.length,
      totalDeclare: arrondi(totalDeclare),
      totalValide: arrondi(totalValide),
      moyenne: fiches.length ? arrondi(totalDeclare / fiches.length) : 0,
      aValider: parEtat.CL.fiches,   // clôturées, en attente du comptable
      enCours: parEtat.CR.fiches,    // encore en saisie chez le visiteur
    },
    parMois: mois.map((m) => ({
      mois: m, forfait: arrondi(parMois[m].forfait), horsForfait: arrondi(parMois[m].horsForfait),
    })),
    parType: Object.values(parType).map((t) => ({ ...t, total: arrondi(t.total) })).sort((a, b) => b.total - a.total),
    parEtat: Object.values(parEtat).map((e) => ({ ...e, total: arrondi(e.total) })),
    // Le classement par visiteur n'a de sens (et n'est autorisé) que pour le comptable.
    parVisiteur: estComptable
      ? Object.values(parVisiteur).map((v) => ({ ...v, total: arrondi(v.total) })).sort((a, b) => b.total - a.total)
      : undefined,
  });
});
