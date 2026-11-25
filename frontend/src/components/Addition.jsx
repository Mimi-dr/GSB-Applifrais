// components/Addition.jsx — Livrable 6 bis : le total réactif (chapitre 6.j à 6.l).
// Deux champs en état, une somme DÉRIVÉE : elle se met à jour à chaque frappe, sans bouton.
// Accessible sur /exercices/addition (une fois connecté).

import { useState } from "react";

export default function Addition() {
  // Deux états indépendants : la valeur de chaque champ.
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);

  // La somme n'est PAS un état : elle se calcule à partir de a et b à chaque rendu (6.s).
  // Number(...) || 0 : un champ vide vaut 0 au lieu de NaN.
  const somme = (Number(a) || 0) + (Number(b) || 0);

  return (
    <div className="carte">
      <h1>Addition</h1>
      <div className="ligne-form">
        {/* Champs contrôlés : la valeur vient de l'état, chaque frappe appelle le setter (6.q) */}
        <input type="number" value={a} onChange={(e) => setA(e.target.value)} />
        <span>+</span>
        <input type="number" value={b} onChange={(e) => setB(e.target.value)} />
      </div>
      {/* setA / setB → React rappelle la fonction → la somme est recalculée → l'écran suit */}
      <p>Somme : <b>{somme}</b></p>
    </div>
  );
}
