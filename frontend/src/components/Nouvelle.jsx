// components/Nouvelle.jsx — Création d'une fiche (visiteur) : le mois, les frais forfaitisés
// et les frais hors forfait sont saisis sur UNE seule page, puis envoyés en une fois.
//
// L'API crée la fiche en plusieurs appels (une route par action) :
//   1. POST /fiches              → crée la fiche du mois (409 si elle existe déjà)
//   2. PUT  /fiches/:id/forfait  → enregistre les quantités forfaitisées
//   3. POST /fiches/:id/lignes   → une fois par frais hors forfait
// Un reçu peut être scanné dès cette page : la photo part tout de suite dans S3 (POST /fiches/analyse),
// et la ligne confirmée garde la clé du reçu ; elle est envoyée avec les autres à l'étape 3.
// Ensuite on ouvre le détail de la fiche (où l'on peut encore scanner un reçu, clôturer…).

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FichesAPI, BaremeAPI } from "../services/api";
import { euros, aujourdhui, moisCourant } from "../constantes";
import ScanRecu from "./ScanRecu";

const LIGNE_VIDE = { date: "", libelle: "", montant: "" };

export default function Nouvelle() {
  const navigate = useNavigate();
  const [mois, setMois] = useState(moisCourant());
  const [bareme, setBareme] = useState([]);          // [{ code, libelle, montant, unite }]
  const [quantites, setQuantites] = useState({});    // { KM: 100, … }
  const [lignes, setLignes] = useState([]);          // frais hors forfait en attente d'envoi
  const [ligne, setLigne] = useState(LIGNE_VIDE);    // le formulaire "frais hors forfait"
  const [erreur, setErreur] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  // Le barème donne la liste des frais forfaitisés et leur prix unitaire.
  useEffect(() => {
    BaremeAPI.lister()
      .then(setBareme)
      .catch((e) => setErreur(e.message));
  }, []);

  // Totaux ESTIMÉS (dérivés de l'état) — le total officiel sera calculé par l'API.
  const estimeForfait = bareme.reduce((s, t) => s + (Number(quantites[t.code]) || 0) * t.montant, 0);
  const estimeHorsForfait = lignes.reduce((s, l) => s + Number(l.montant), 0);

  // Ajoute un frais hors forfait à la liste locale (rien n'est encore envoyé).
  function ajouterLigne(e) {
    e.preventDefault();
    setLignes([...lignes, ligne]);
    setLigne(LIGNE_VIDE);
  }

  function retirerLigne(index) {
    setLignes(lignes.filter((_, i) => i !== index));
  }

  // Crée la fiche puis la remplit, dans l'ordre.
  async function creer() {
    setErreur(null);
    // Le bouton n'est pas dans un <form> : le "max" du champ mois ne bloque pas tout seul.
    if (mois > moisCourant()) {
      setErreur("Le mois de la fiche ne peut pas être dans le futur.");
      return;
    }
    setEnvoi(true);
    let fiche = null;
    try {
      fiche = await FichesAPI.creer(mois);
      const lignesForfait = bareme.map((t) => ({ codeType: t.code, quantite: Number(quantites[t.code]) || 0 }));
      await FichesAPI.majForfait(fiche._id, lignesForfait);
      for (const l of lignes) {
        await FichesAPI.ajouterLigne(fiche._id, l);
      }
      navigate(`/fiches/${fiche._id}`);
    } catch (err) {
      if (fiche) {
        // La fiche existe déjà en base : on l'ouvre pour que le visiteur termine la saisie.
        navigate(`/fiches/${fiche._id}`);
      } else {
        setErreur(err.message);  // ex. 409 "Doublon : une fiche existe déjà pour ce mois"
        setEnvoi(false);
      }
    }
  }

  return (
    <div>
      <p><Link to="/">← Retour aux fiches</Link></p>
      <h1>Nouvelle fiche</h1>
      {erreur && <div className="banniere-erreur">{erreur}</div>}

      <section className="carte">
        <label className="ligne-forfait">
          <span>Mois de la fiche</span>
          <input type="month" value={mois} max={moisCourant()} onChange={(e) => setMois(e.target.value)} required
            style={{ width: "auto" }} />
        </label>
      </section>

      <div className="deux-colonnes">
        {/* ---- Frais forfaitisés ---- */}
        <section className="carte">
          <h2>Frais forfaitisés</h2>
          {bareme.map((t) => (
            <label key={t.code} className="ligne-forfait">
              <span>{t.libelle} <small>({euros(t.montant)} / {t.unite})</small></span>
              <input
                type="number" min="0" step="1"
                value={quantites[t.code] ?? 0}
                onChange={(e) => setQuantites({ ...quantites, [t.code]: e.target.value })}
              />
            </label>
          ))}
          <p className="discret">Forfait estimé : {euros(estimeForfait)}</p>
        </section>

        {/* ---- Frais hors forfait ---- */}
        <section className="carte">
          <h2>Frais hors forfait</h2>
          {lignes.length === 0 && <p className="discret">Aucun frais hors forfait.</p>}
          <ul className="lignes">
            {lignes.map((l, i) => (
              <li key={i}>
                <span>{new Date(l.date).toLocaleDateString("fr-FR")} · {l.libelle} · <b>{euros(Number(l.montant))}</b>{l.justificatif && " · 📎 reçu"}</span>
                <button type="button" className="lien danger" onClick={() => retirerLigne(i)}>supprimer</button>
              </li>
            ))}
          </ul>
          <form className="ligne-form" onSubmit={ajouterLigne}>
            <input type="date" value={ligne.date} max={aujourdhui()} required
              onChange={(e) => setLigne({ ...ligne, date: e.target.value })} />
            <input placeholder="libellé" value={ligne.libelle} required maxLength={100}
              onChange={(e) => setLigne({ ...ligne, libelle: e.target.value })} />
            <input type="number" placeholder="montant" min="0.01" step="0.01" value={ligne.montant} required
              onChange={(e) => setLigne({ ...ligne, montant: e.target.value })} />
            <button>+ Ajouter</button>
          </form>
          <ScanRecu onAjout={(l) => setLignes([...lignes, l])} />
        </section>
      </div>

      <div className="actions">
        <span className="discret">Total estimé : {euros(estimeForfait + estimeHorsForfait)}</span>{" "}
        <button onClick={creer} disabled={envoi || !mois}>
          {envoi ? "Création…" : "Créer la fiche"}
        </button>
      </div>
    </div>
  );
}
