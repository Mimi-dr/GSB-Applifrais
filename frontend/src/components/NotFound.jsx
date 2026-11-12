// components/NotFound.jsx — la page affichée pour une URL inconnue (au lieu d'une page blanche).
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="page-login">
      <div className="carte">
        <h1>404 — page introuvable</h1>
        <Link to="/">Retour à l'accueil</Link>
      </div>
    </div>
  );
}
