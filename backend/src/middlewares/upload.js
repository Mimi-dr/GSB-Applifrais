// middlewares/upload.js — recevoir la photo d'un reçu (chapitre 7.6).
//
// Un fichier n'arrive pas en JSON mais en "multipart/form-data". multer sait lire ce format
// et range le fichier dans req.file.

const multer = require("multer");
const AppError = require("../utils/AppError");

const upload = multer({
  // memoryStorage : le fichier reste en mémoire (req.file.buffer), jamais écrit sur le disque
  // du serveur. On l'envoie ensuite directement dans S3.
  storage: multer.memoryStorage(),
  // 5 Mo maximum : protège le serveur contre un envoi énorme (saturation de la mémoire).
  limits: { fileSize: 5 * 1024 * 1024 },
  // On n'accepte que des images (jpeg, png…) : un .exe ou un .html serait refusé.
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);  // accepté
    else cb(new AppError("Le reçu doit être une image", 400));  // refusé
  },
});

module.exports = upload;
