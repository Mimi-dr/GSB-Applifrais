// controllers/stats.controller.js — les tableaux de bord du comptable (chapitre 5).
// Un pipeline d'agrégation = une chaîne de montage : chaque étape transforme les documents
// et passe le résultat à la suivante. C'est l'équivalent documentaire de JOIN + GROUP BY.

const Fiche = require("../models/fiche.model");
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
