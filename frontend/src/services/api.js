// services/api.js — TOUS les appels réseau du front, au même endroit (chapitre 6.2).
// Pourquoi ? On colle le jeton une seule fois, on gère les erreurs une seule fois,
// et si l'adresse de l'API change, on ne touche qu'ici.

// L'URL de l'API vient de frontend/.env (VITE_API_URL). Valeur de secours pour le dev local.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1";

// --- La session : le jeton + le profil, rangés dans le navigateur (localStorage) ---

export function getToken() {
  return localStorage.getItem("token");
}

export function getVisiteur() {
  // JSON.parse peut planter si la valeur est abîmée : try/catch → null.
  try {
    return JSON.parse(localStorage.getItem("visiteur"));
  } catch {
    return null;
  }
}

export function setSession(token, visiteur) {
  localStorage.setItem("token", token);
  localStorage.setItem("visiteur", JSON.stringify(visiteur));  // localStorage ne stocke que du texte
}

export function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("visiteur");
  location.href = "/login";  // rechargement complet vers l'écran de connexion
}

// --- L'appel générique : colle le jeton, centralise les erreurs ---

async function http(path, options = {}) {
  const token = getToken();
  // Un fichier (FormData) ne s'envoie PAS en JSON : le navigateur pose lui-même le bon
  // Content-Type (multipart/form-data). On ne met "application/json" que pour le reste.
  const estFichier = options.body instanceof FormData;

  const res = await fetch(`${API_URL}${path}`, {
    ...options,  // method, body…
    headers: {
      ...(estFichier ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),  // le "bracelet" JWT
    },
  });

  // 401 avec un jeton = jeton expiré ou invalide → on déconnecte proprement.
  // (Sans jeton, c'est un échec de connexion : on laisse le message s'afficher sur l'écran de login.)
  if (res.status === 401 && token) {
    logout();
    throw new Error("Session expirée");
  }

  // Une réponse d'erreur (4xx, 5xx) devient une exception avec le message de l'API.
  if (!res.ok) {
    const corps = await res.json().catch(() => ({}));  // corps illisible → objet vide
    // Si Zod a refusé des champs, on les liste : "Données invalides (montant : …)".
    const details = corps.champs?.map((c) => `${c.champ} : ${c.message}`).join(", ");
    const err = new Error((corps.error || `Erreur ${res.status}`) + (details ? ` (${details})` : ""));
    err.status = res.status;  // pour réagir au code (ex. 409) côté écran
    throw err;
  }

  if (res.status === 204) return null;  // 204 = succès sans corps (ex. suppression)
  return res.json();
}

// --- Les actions métier : chaque fonction = UNE route de l'API ---

export const AuthAPI = {
  login: (email, password) =>
    http("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
};

export const FichesAPI = {
  lister: () => http("/fiches"),
  lire: (id) => http(`/fiches/${id}`),
  creer: (mois) => http("/fiches", { method: "POST", body: JSON.stringify({ mois }) }),
  majForfait: (id, lignesForfait) =>
    http(`/fiches/${id}/forfait`, { method: "PUT", body: JSON.stringify({ lignesForfait }) }),
  ajouterLigne: (id, ligne) =>
    http(`/fiches/${id}/lignes`, { method: "POST", body: JSON.stringify(ligne) }),
  supprimerLigne: (id, ligneId) => http(`/fiches/${id}/lignes/${ligneId}`, { method: "DELETE" }),
  supprimer: (id) => http(`/fiches/${id}`, { method: "DELETE" }),
  cloturer: (id) => http(`/fiches/${id}/cloturer`, { method: "PUT" }),
  valider: (id) => http(`/fiches/${id}/valider`, { method: "PUT" }),
  payer: (id) => http(`/fiches/${id}/payer`, { method: "PUT" }),
  rembourser: (id) => http(`/fiches/${id}/rembourser`, { method: "PUT" }),
  // Le reçu part dans un FormData, sous le nom "recu" attendu par multer côté API.
  // Sans id (écran de création, fiche pas encore créée) → POST /fiches/analyse.
  analyser: (id, fichier) => {
    const fd = new FormData();
    fd.append("recu", fichier);
    return http(id ? `/fiches/${id}/analyse` : "/fiches/analyse", { method: "POST", body: fd });
  },
  // encodeURIComponent : la clé contient un "/", on l'encode pour l'URL.
  justificatif: (id, cle) => http(`/fiches/${id}/justificatif?cle=${encodeURIComponent(cle)}`),
};

// Visiteur : ses propres chiffres ; comptable : tous les visiteurs (le serveur décide selon le jeton).
export const StatsAPI = {
  tableauDeBord: () => http("/stats/tableau-de-bord"),
};

export const BaremeAPI = {
  lister: () => http("/bareme"),
};
