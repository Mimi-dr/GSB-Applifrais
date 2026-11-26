// services/stockage.js — déposer un reçu dans S3 et fabriquer un lien signé (chapitres 7.3 à 7.5).
// Règle : la base pour les DONNÉES, le stockage objet pour les FICHIERS.
// La fiche ne garde que la CLÉ du fichier (ex. "justificatifs/9f1c….jpg"), jamais l'image.

const crypto = require("crypto");
const { PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const s3 = require("../config/s3");
const AppError = require("../utils/AppError");

// Si le bucket n'est pas configuré dans le .env, on répond 503 ("service indisponible")
// avec un message clair, plutôt qu'une erreur AWS incompréhensible.
function verifierConfig() {
  if (!process.env.S3_BUCKET || !process.env.S3_KEY)
    throw new AppError("Stockage S3 non configuré (voir backend/.env)", 503);
}

// Extension du fichier selon son type ("image/png" → "png"). Par défaut "jpg".
function extension(contentType) {
  return { "image/png": "png", "image/webp": "webp" }[contentType] || "jpg";
}

// Dépose le fichier et renvoie sa CLÉ.
async function televerser(buffer, contentType) {
  verifierConfig();
  // randomUUID() = identifiant aléatoire impossible à deviner → personne ne peut "tomber" sur un reçu.
  const cle = `justificatifs/${crypto.randomUUID()}.${extension(contentType)}`;
  // s3.send(commande) : on envoie la commande "dépose cet objet" au bucket.
  await s3.send(new PutObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: cle,
    Body: buffer,              // le contenu du fichier (en mémoire, grâce à multer)
    ContentType: contentType,  // pour que le navigateur l'affiche comme une image
  }));
  return cle;
}

// Fabrique une URL temporaire (5 min) vers un fichier PRIVÉ.
// Le bucket reste fermé au public ; seul ce lien signé ouvre la porte, et il expire vite (RGPD).
async function lienTemporaire(cle) {
  verifierConfig();
  return getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: cle }),
    { expiresIn: 300 }  // 300 secondes = 5 minutes
  );
}

// Efface une liste de fichiers (ex. les reçus d'une fiche supprimée).
// Un fichier par commande DeleteObject : Backblaze B2 gère mal l'effacement groupé (DeleteObjects).
// Renvoie les clés qui n'ont PAS pu être effacées, pour que l'appelant puisse le signaler.
async function effacer(cles) {
  if (cles.length === 0) return [];
  verifierConfig();
  const resultats = await Promise.allSettled(
    cles.map((cle) => s3.send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: cle })))
  );
  return cles.filter((_, i) => resultats[i].status === "rejected");
}

module.exports = { televerser, lienTemporaire, effacer };
