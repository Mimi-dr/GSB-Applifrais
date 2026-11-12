// components/Layout.jsx — la coquille des écrans privés (chapitre 6.4 bis).
// Barre du haut (appli, qui est connecté, déconnexion) écrite UNE fois pour tous les écrans privés.

import { Outlet, Link } from "react-router-dom";
import { getVisiteur, logout } from "../services/api";

export default function Layout() {
  const v = getVisiteur();  // le profil rangé à la connexion
  return (
    <>
      <header className="barre">
        <Link to="/" className="marque">GSB AppliFrais</Link>
        <div className="qui">
          {/* v?.prenom : "?." évite de planter si v est null */}
          <span>{v?.prenom} {v?.nom} · {v?.role}</span>
          <button className="petit" onClick={logout}>Déconnexion</button>
        </div>
      </header>
      {/* <Outlet /> : l'emplacement où s'affiche l'écran de la route enfant (Liste ou Detail) */}
      <main className="contenu"><Outlet /></main>
    </>
  );
}
