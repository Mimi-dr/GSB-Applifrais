// components/Login.jsx — Écran 1 : la connexion (chapitre 6.5).
// Deux champs contrôlés, un bouton. Au clic : POST /auth/login, on range le jeton, on redirige.

import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { AuthAPI, setSession, getToken } from "../services/api";

export default function Login() {
  // Étape 1 — l'état du formulaire. Pré-rempli avec Bunisset pour aller vite en démo.
  const [email, setEmail] = useState("bunisset@gsb.fr");
  const [password, setPassword] = useState("gsb123");
  const [erreur, setErreur] = useState(null);
  const [enCours, setEnCours] = useState(false);  // désactive le bouton pendant l'appel (anti double-clic)
  const nav = useNavigate();                        // fonction pour changer d'écran par le code

  // Déjà connecté ? Inutile de revoir le formulaire.
  if (getToken()) return <Navigate to="/" replace />;

  // Étape 2 — la soumission.
  async function soumettre(e) {
    e.preventDefault();  // un <form> rechargerait la page par défaut : on l'en empêche
    setErreur(null);
    setEnCours(true);
    try {
      const { token, visiteur } = await AuthAPI.login(email, password);
      setSession(token, visiteur);  // on range la session AVANT de rediriger…
      nav("/");                     // …pour que "Mes fiches" trouve déjà le jeton
    } catch (err) {
      setErreur(err.message);       // ex. "Identifiants invalides" (401) ou "Trop de tentatives" (429)
    } finally {
      setEnCours(false);            // finally : exécuté que ça réussisse ou non
    }
  }

  // Étape 3 — l'affichage. L'écran est une FONCTION DE L'ÉTAT : l'état change → React redessine.
  return (
    <div className="page-login">
      <form className="carte login" onSubmit={soumettre}>
        <h1>GSB AppliFrais</h1>
        <label>
          Email
          {/* Champ contrôlé : value vient de l'état, onChange met l'état à jour à chaque frappe */}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Mot de passe
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {/* {erreur && …} = "affiche seulement si erreur n'est pas vide" */}
        {erreur && <p className="erreur">{erreur}</p>}
        <button disabled={enCours}>{enCours ? "Connexion…" : "Se connecter"}</button>
      </form>
    </div>
  );
}
