// components/Liste.jsx — Écran 2 (visiteur : "Mes fiches") ET écran 4 (comptable : "Toutes les fiches").
// Un seul composant, deux rendus selon le rôle (chapitre 6.6).

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FichesAPI, getVisiteur } from "../services/api";
import { ETATS, euros } from "../constantes";

export default function Liste() {
  const role = getVisiteur()?.role;
  const navigate = useNavigate();
  const [fiches, setFiches] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [filtreMois, setFiltreMois] = useState("");  // filtrer par mois "2026-06" ("" = tous)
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

  // Le visiteur supprime une fiche encore en cours de saisie (DELETE /fiches/:id).
  async function supprimer(f) {
    if (!window.confirm(`Supprimer la fiche ${f.mois} ? Cette action est définitive.`)) return;
    setErreur(null);
    try {
      await FichesAPI.supprimer(f._id);
      charger();
    } catch (err) {
      setErreur(err.message);  // ex. 409 si la fiche a été clôturée entre-temps
    }
  }

  // Les 3 états d'un écran qui charge des données : chargement / erreur / données.
  if (chargement) return <p>Chargement…</p>;

  // Les filtres (mois, état) donnent une valeur DÉRIVÉE (calculée à chaque rendu), pas un état de plus.
  const affichees = fiches
    .filter((f) => !filtreMois || f.mois === filtreMois)
    .filter((f) => !filtre || f.etat === filtre);

  return (
    <div>
      {/* Le titre change selon le rôle */}
      <h1>{role === "comptable" ? "Toutes les fiches" : "Mes fiches"}</h1>
      {erreur && <div className="banniere-erreur">{erreur}</div>}

      <div className="ligne-form">
        {/* Filtre par mois, pour les deux rôles */}
        <label>
          Mois :{" "}
          <input type="month" value={filtreMois} onChange={(e) => setFiltreMois(e.target.value)} />
        </label>
        {filtreMois && (
          <button type="button" className="lien" onClick={() => setFiltreMois("")}>Tous les mois</button>
        )}

        {/* Le comptable peut aussi ne voir que les fiches à valider (état CL) */}
        {role === "comptable" && (
          <label>
            État :{" "}
            <select value={filtre} onChange={(e) => setFiltre(e.target.value)}>
              <option value="">Tous les états</option>
              {Object.entries(ETATS).map(([code, libelle]) => (
                <option key={code} value={code}>{libelle}</option>
              ))}
            </select>
          </label>
        )}

        {/* La création se fait sur sa propre page (mois + frais), réservée au visiteur */}
        {role === "visiteur" && (
          <button type="button" style={{ marginLeft: "auto" }} onClick={() => navigate("/fiches/nouvelle")}>
            Nouvelle fiche
          </button>
        )}
      </div>

      {affichees.length === 0 ? (
        <p className="discret">
          {fiches.length === 0 ? "Aucune fiche pour l'instant." : "Aucune fiche ne correspond au filtre."}
        </p>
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
                  {/* Suppression : visiteur, fiche pas encore clôturée. La vraie barrière est côté API (409). */}
                  {role === "visiteur" && f.etat === "CR" && (
                    <button className="lien danger" onClick={() => supprimer(f)}>Supprimer</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
