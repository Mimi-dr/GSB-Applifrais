// config/s3.js — le client qui parle au bucket S3 (chapitre 7.5).

// S3Client = l'objet du SDK AWS qui envoie les commandes (déposer, lire…) au stockage.
const { S3Client } = require("@aws-sdk/client-s3");

const s3 = new S3Client({
  region: process.env.S3_REGION,                       // eu-west-3 = Paris (données en Europe, RGPD)
  endpoint: process.env.S3_ENDPOINT || undefined,      // vide = AWS ; rempli = R2 / MinIO / Scaleway
  credentials: {                                       // la clé d'accès + son secret (dans le .env)
    accessKeyId: process.env.S3_KEY || "",
    secretAccessKey: process.env.S3_SECRET || "",
  },
  // Les fournisseurs "compatibles S3" veulent des URL du type https://hote/bucket/cle.
  // "!!" transforme la chaîne en booléen : true si un endpoint est renseigné.
  forcePathStyle: !!process.env.S3_ENDPOINT,
});

module.exports = s3;
