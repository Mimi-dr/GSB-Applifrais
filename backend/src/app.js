// app.js — l'application Express : la chaîne de middlewares + les routes (chapitre 2.8).
// On la sépare de server.js (le démarrage) pour pouvoir la tester sans ouvrir de port.
//
// L'ORDRE des app.use compte : une requête traverse les maillons de haut en bas
// (helmet → cors → express.json → routes), et le gestionnaire d'erreurs est le DERNIER.

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const AppError = require("./utils/AppError");

const app = express();

// Ne pas annoncer "X-Powered-By: Express" : moins d'informations pour un attaquant (A05).
app.disable("x-powered-by");

// helmet pose une série d'en-têtes de sécurité HTTP (anti-clickjacking, anti-sniffing de type…).
app.use(helmet());

// CORS en liste blanche : SEUL le front (CLIENT_URL) a le droit d'appeler l'API depuis un navigateur.
// Jamais "*" en production.
app.use(cors({ origin: process.env.CLIENT_URL }));

// Lit le corps JSON des requêtes et le range dans req.body. Limite 100 ko contre les envois géants.
app.use(express.json({ limit: "100kb" }));

// Une route de santé, hors version : "l'API répond-elle ?" (Livrable 2 bis).
app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// Toute l'API métier, versionnée : un futur /api/v2 ne casserait pas les clients v1.
app.use("/api/v1", require("./routes"));

// Aucune route n'a répondu → 404 en JSON (au lieu de la page HTML par défaut d'Express).
app.use((req, res, next) => next(new AppError("Route introuvable", 404)));

// Dernier maillon : toutes les erreurs arrivent ici et repartent en JSON propre.
app.use(require("./middlewares/errorHandler"));

module.exports = app;
