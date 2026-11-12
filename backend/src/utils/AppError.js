// utils/AppError.js — une erreur qui transporte son code HTTP (chapitre 2.6).
// Usage dans un contrôleur : throw new AppError("Fiche introuvable", 404);
// Le gestionnaire d'erreurs central lira statusCode pour répondre avec le bon code.

// "extends Error" : AppError est une erreur JavaScript normale, avec un champ en plus.
class AppError extends Error {
  constructor(message, statusCode = 500) {  // 500 par défaut = "erreur serveur"
    super(message);                          // appelle le constructeur de Error (qui range le message)
    this.statusCode = statusCode;            // on ajoute le code HTTP
  }
}

module.exports = AppError;
