// utils/assertId.js — 1re défense de chaque contrôleur : l'id a-t-il la bonne forme ? (chapitre 4.2)
// Un ObjectId MongoDB fait 24 caractères hexadécimaux. Si on reçoit "abc", on répond 400
// tout de suite, au lieu de laisser Mongo planter avec une erreur illisible.

const mongoose = require("mongoose");
const AppError = require("./AppError");

function assertId(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError("Identifiant invalide", 400);
}

module.exports = assertId;
