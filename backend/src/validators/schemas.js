// validators/schemas.js — la forme ATTENDUE de chaque entrée, vérifiée par Zod (chapitres 4 et 8.2).
//
// Règle d'or : ne jamais faire confiance à ce qui vient du client.
// schema.parse(req.body) renvoie les données propres, OU lance une ZodError → 400.
// C'est notamment ce qui bloque l'injection NoSQL : { "$gt": "" } n'est pas une chaîne → rejeté.

const { z } = require("zod");

// Connexion : email et mot de passe doivent être des CHAÎNES (pas des objets).
const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

// Une note de frais porte sur des dépenses DÉJÀ faites : rien dans le futur.
// Le mois en cours ("2026-11"), en heure locale du serveur. Les chaînes "AAAA-MM" se comparent dans l'ordre.
function moisCourant() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
// La fin de la journée d'aujourd'hui : toute date jusqu'à ce soir minuit est acceptée.
function finDuJour() {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
}

// Créer une fiche : seulement le mois, au format "2026-06" avec un mois de 01 à 12, pas dans le futur.
const creerFicheSchema = z.object({
  mois: z.string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Format attendu : AAAA-MM")
    .refine((m) => m <= moisCourant(), "Le mois ne peut pas être dans le futur"),
});

// Une ligne hors forfait.
// z.coerce : convertit ce qui arrive ("47.5" → 47.5, "2026-06-03" → Date). Pratique depuis un formulaire.
const ligneHorsForfaitSchema = z.object({
  date: z.coerce.date().refine((d) => d <= finDuJour(), "La date ne peut pas être dans le futur"),
  libelle: z.string().trim().min(1).max(100),
  montant: z.coerce.number().positive().max(100000),
  justificatif: z.string().startsWith("justificatifs/").optional(),  // une clé S3 produite par NOTRE API
});

// Les quantités forfaitisées : un tableau de { codeType, quantite }.
const forfaitSchema = z.object({
  lignesForfait: z
    .array(z.object({
      codeType: z.enum(["KM", "EF", "NUI", "REP"]),
      quantite: z.coerce.number().int().min(0).max(100000),  // entier positif ou nul
    }))
    // refine = règle sur mesure : un même code ne doit pas apparaître deux fois.
    .refine((l) => new Set(l.map((x) => x.codeType)).size === l.length, "Code de frais en double"),
});

module.exports = { loginSchema, creerFicheSchema, ligneHorsForfaitSchema, forfaitSchema };
