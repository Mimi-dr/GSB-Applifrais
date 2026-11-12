// controllers/auth.controller.js — la connexion (chapitre 3.7).
// Un "contrôleur" = la fonction qui traite une route : elle lit la requête et produit la réponse.

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Visiteur = require("../models/visiteur.model");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { loginSchema } = require("../validators/schemas");

// POST /api/v1/auth/login  { email, password }  →  { token, visiteur }
exports.login = asyncHandler(async (req, res) => {
  // ① Zod impose des CHAÎNES : un { "$gt": "" } (injection NoSQL) est rejeté ici, en 400.
  const { email, password } = loginSchema.parse(req.body);

  // ② On cherche le compte par son email.
  const v = await Visiteur.findOne({ email });

  // ③ bcrypt.compare re-hache le mot de passe saisi et compare les empreintes.
  //    Si l'email est inconnu OU le mot de passe faux : LE MÊME message.
  //    Distinguer les deux dirait à un attaquant quels emails existent.
  if (!v || !(await bcrypt.compare(password, v.motDePasseHash)))
    throw new AppError("Identifiants invalides", 401);

  // ④ On signe un jeton qui ne contient QUE l'id (sub = "subject") et le rôle.
  //    Jamais le mot de passe : un JWT est signé, pas chiffré — tout le monde peut le lire.
  //    expiresIn "8h" : durée de vie courte, car un JWT ne se révoque pas facilement.
  const token = jwt.sign(
    { sub: String(v._id), role: v.role },
    process.env.JWT_SECRET,
    { expiresIn: "8h" }
  );

  // On renvoie le jeton + un profil minimal : exactement ce que setSession() range côté front.
  res.json({ token, visiteur: { id: v._id, nom: v.nom, prenom: v.prenom, role: v.role } });
});

// GET /api/v1/auth/me — "qui suis-je ?" : requireAuth a déjà décodé le jeton dans req.user.
exports.moi = (req, res) => res.json(req.user);
