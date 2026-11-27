// main.jsx — le point d'entrée : accroche React au HTML, déclare les routes et la garde (chapitre 6.4).

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { getToken } from "./services/api";
import Login from "./components/Login";
import Layout from "./components/Layout";
import Liste from "./components/Liste";
import Detail from "./components/Detail";
import Nouvelle from "./components/Nouvelle";
import NotFound from "./components/NotFound";
import Addition from "./components/Addition";
import Stats from "./components/Stats";
import "./styles.css";

// La garde : pas de jeton → redirection vers /login.
// C'est du CONFORT (ne pas afficher un écran vide et cassé). La vraie sécurité,
// c'est l'API qui répond 401 sans jeton valide.
function Privee({ children }) {
  return getToken() ? children : <Navigate to="/login" replace />;
}

// createRoot(...).render(...) : React prend possession du <div id="root"> et y dessine l'appli.
createRoot(document.getElementById("root")).render(
  // StrictMode : en développement, React signale les mauvaises pratiques (aucun effet en production).
  <StrictMode>
    {/* BrowserRouter : navigation entre écrans SANS recharger la page */}
    <BrowserRouter>
      <Routes>
        {/* Route publique */}
        <Route path="/login" element={<Login />} />
        {/* Routes privées : Layout (la barre commune) enveloppe Liste et Detail */}
        <Route element={<Privee><Layout /></Privee>}>
          <Route path="/" element={<Liste />} />
          {/* Route statique : React Router la préfère à /fiches/:id, "nouvelle" n'est donc pas pris pour un id */}
          <Route path="/fiches/nouvelle" element={<Nouvelle />} />
          <Route path="/fiches/:id" element={<Detail />} />
          {/* Statistiques : visiteur (les siennes) et comptable (toutes) */}
          <Route path="/stats" element={<Stats />} />
          {/* Exercice du Livrable 6 bis, hors parcours métier */}
          <Route path="/exercices/addition" element={<Addition />} />
        </Route>
        {/* Attrape-tout : toute autre URL → page 404 au lieu d'une page blanche */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
