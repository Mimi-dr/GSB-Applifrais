// components/Liste.jsx — Écran 2 (visiteur : "Mes fiches") ET écran 4 (comptable : "Toutes les fiches").
// Un seul composant, deux rendus selon le rôle (chapitre 6.6).

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FichesAPI, getVisiteur } from "../services/api";
import { ETATS, euros } from "../constantes";

// Le mois en cours au format "2026-10", pour pré-remplir le champ.
function moisCourant() {
  return new Date().toISOString().slice(0, 7);
}

export default function Liste() {
  const role = getVisiteur()?.role;
  const [fiches, setFiches] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [mois, setMois] = useState(moisCourant());
  const [filtre, setFiltre] = useState("");  // comptable : filtrer par état ("" = tous)

  // Va chercher les fiches (GET /fiches) et les range dans l'état → le tableau se redessine.
  function charger() {
    FichesAPI.lister()
      .then((data) => setFiches(data))
      .catch((e) => setErreur(e.message))
      .finally(() => setChargement(false));
  }

  // [] = une seule fois, quand l'écran apparaît. Sans ce tableau : boucle infinie d'appels.
  useEffect(() => {
    charger();
  }, []);

  // Étape 2 — créer une fiche (visiteur).
  async function creer(e) {
    e.preventDefault();
    setErreur(null);
    try {
      await FichesAPI.creer(mois);
      charger();  // on RECHARGE plutôt que deviner : l'écran reflète exactement la base
    } catch (err) {
      setErreur(err.message);  // ex. 409 "Doublon : une fiche existe déjà pour ce mois"
    }
  }

  // Écran 4 — le comptable valide une fiche clôturée directement depuis la liste (PUT /fiches/:id/valider).
  async function valider(id) {
    setErreur(null);
    try {
      await FichesAPI.valider(id);
      charger();  // la fiche passe en "Validée" : on relit la liste depuis la base
    } catch (err) {
      setErreur(err.message);  // ex. 409 si quelqu'un l'a déjà validée entre-temps
    }
  }

  // Les 3 états d'un écran qui charge des données : chargement / erreur / données.
  if (chargement) return <p>Chargement…</p>;

  // Le filtre par état est une valeur DÉRIVÉE (calculée à chaque rendu), pas un état de plus.
  const affichees = filtre ? fiches.filter((f) => f.etat === filtre) : fiches;

  return (
    <div>
      {/* Le titre change selon le rôle */}
      <h1>{role === "comptable" ? "Toutes les fiches" : "Mes fiches"}</h1>
      {erreur && <div className="banniere-erreur">{erreur}</div>}

      {/* Le formulaire de création n'existe que pour le visiteur */}
      {role === "visiteur" && (
        <form className="ligne-form" onSubmit={creer}>
          <input type="month" value={mois} onChange={(e) => setMois(e.target.value)} required />
          <button>Nouvelle fiche</button>
        </form>
      )}

      {/* Le comptable peut ne voir que les fiches à valider (état CL) */}
      {role === "comptable" && (
        <div className="ligne-form">
          <label>
            Filtrer :{" "}
            <select value={filtre} onChange={(e) => setFiltre(e.target.value)}>
              <option value="">Tous les états</option>
              {Object.entries(ETATS).map(([code, libelle]) => (
                <option key={code} value={code}>{libelle}</option>
              ))}
            </select>
          </label>
        </div>
      )}

      {affichees.length === 0 ? (
        <p className="discret">Aucune fiche pour l'instant.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Mois</th>
              {/* colonne en plus pour le comptable */}
              {role === "comptable" && <th>Visiteur</th>}
              <th>État</th>
              <th className="nombre">Total</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {/* .map transforme chaque fiche en une ligne <tr>. key = l'_id Mongo, unique et stable */}
            {affichees.map((f) => (
              <tr key={f._id}>
                <td>{f.mois}</td>
                {role === "comptable" && <td>{f.visiteur?.prenom} {f.visiteur?.nom}</td>}
                <td><span className={`etat etat-${f.etat}`}>{ETATS[f.etat]}</span></td>
                <td className="nombre">{euros(f.total)}</td>
                <td className="cellule-actions">
                  <Link to={`/fiches/${f._id}`}>
                    {role === "comptable" && f.etat === "CL" ? "Contrôler" : "Ouvrir"}
                  </Link>
                  {/* Bouton réservé au comptable, seulement sur une fiche clôturée (maquette écran 4).
                      C'est du confort : la vraie barrière est requireRole("comptable") côté API. */}
                  {role === "comptable" && f.etat === "CL" && (
                    <button className="vert petit" onClick={() => valider(f._id)}>Valider</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="discret">
        {role === "comptable"
          ? "Le comptable voit toutes les fiches et peut valider les clôturées."
          : "Tu ne vois que tes fiches : c'est l'API qui filtre, côté serveur."}
      </p>
    </div>
  );
}
