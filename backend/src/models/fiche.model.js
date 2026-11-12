// models/fiche.model.js — LE cœur de l'application (chapitre 1.6).
//
// Décisions de modélisation (à savoir dire au jury) :
//  - lignes de frais        → EMBARQUÉES : toujours lues avec la fiche, jamais seules, taille bornée.
//  - historique des états   → EMBARQUÉ  : petit, lu avec la fiche, sert à la traçabilité.
//  - visiteur               → RÉFÉRENCÉ : partagé par plusieurs fiches et mutable (il change d'email…).
//  - barème                 → RÉFÉRENCÉ : collection typesFrais, partagée et évolutive.

const mongoose = require("mongoose");
const bareme = require("../config/bareme");

// Les codes autorisés, définis une seule fois et réutilisés plus bas.
const CODES_FORFAIT = ["KM", "EF", "NUI", "REP"];
const ETATS = ["CR", "CL", "VA", "MP", "RB"];  // Créée, Clôturée, Validée, Mise en paiement, Remboursée

// Une ligne de frais FORFAITISÉ : un code + une quantité (ex. 100 km).
const ligneForfaitSchema = new mongoose.Schema(
  {
    codeType: { type: String, enum: CODES_FORFAIT, required: true },
    quantite: { type: Number, required: true, min: 0 },
  },
  { _id: false }  // jamais ciblée individuellement → pas besoin de son propre identifiant
);

// Une ligne HORS FORFAIT : un frais libre (péage, train…). Elle GARDE son _id,
// car on veut pouvoir en supprimer une précise.
const ligneHorsForfaitSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  libelle: { type: String, required: true, maxlength: 100 },
  montant: { type: Number, required: true, min: 0 },
  justificatif: { type: String },  // la CLÉ du reçu dans S3 (ex. "justificatifs/abc.jpg"), jamais l'image
});

// Un événement d'historique : quel état, qui l'a déclenché, quand.
const evenementSchema = new mongoose.Schema(
  {
    etat: { type: String, enum: ETATS, required: true },
    par: { type: mongoose.Schema.Types.ObjectId, ref: "Visiteur" },  // lien vers l'auteur de l'action
    date: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ficheSchema = new mongoose.Schema(
  {
    // Référence : on stocke l'_id du visiteur ; "ref" permet à populate() de le "rapprocher".
    visiteur: { type: mongoose.Schema.Types.ObjectId, ref: "Visiteur", required: true },
    // match : le mois doit ressembler à "2026-05" (4 chiffres, tiret, 2 chiffres).
    mois: { type: String, required: true, match: /^\d{4}-\d{2}$/ },
    // Code court à 2 lettres : sûr à comparer, sans accents, stable si le libellé affiché change.
    etat: { type: String, enum: ETATS, default: "CR" },
    lignesForfait: [ligneForfaitSchema],        // [ ] = un TABLEAU de sous-documents embarqués
    lignesHorsForfait: [ligneHorsForfaitSchema],
    historiqueEtats: [evenementSchema],
    // Version de la forme du document : le jour où elle change, on saura quelles fiches migrer.
    schemaVersion: { type: Number, default: 1 },
  },
  // toJSON/toObject virtuals : inclure le champ calculé "total" dans les réponses JSON.
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// Index UNIQUE composé = la règle métier "un visiteur, au plus une fiche par mois", gravée dans la base.
// Une 2ᵉ fiche du même mois → erreur 11000 (clé dupliquée), quel que soit le code appelant.
ficheSchema.index({ visiteur: 1, mois: 1 }, { unique: true });

// Index de PERFORMANCE : le comptable filtre souvent par état ("les CL à valider").
// Sans lui : COLLSCAN (lit tout). Avec : IXSCAN (saute aux bonnes fiches).
ficheSchema.index({ etat: 1 });

// Le total est un champ VIRTUEL : jamais stocké, recalculé à chaque lecture à partir des lignes.
// Donc toujours juste par construction (impossible d'oublier de le mettre à jour).
// "function" classique (pas une flèche) car on a besoin de "this" = la fiche.
ficheSchema.virtual("total").get(function () {
  // reduce parcourt le tableau en cumulant : s = somme courante, l = ligne courante, 0 = départ.
  const forfait = (this.lignesForfait || []).reduce(
    (s, l) => s + l.quantite * bareme.montant(l.codeType), 0);
  const hors = (this.lignesHorsForfait || []).reduce((s, l) => s + l.montant, 0);
  // Arrondi au centime : évite les 74.30000000001 dus aux nombres à virgule.
  return Math.round((forfait + hors) * 100) / 100;
});

module.exports = mongoose.model("Fiche", ficheSchema);
module.exports.CODES_FORFAIT = CODES_FORFAIT;
