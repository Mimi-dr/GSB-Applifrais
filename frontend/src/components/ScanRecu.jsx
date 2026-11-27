// components/ScanRecu.jsx — Écran 5 : scanner un reçu (chapitre 7).
// 1) la photo part vers /analyse : l'API la range dans S3 et PROPOSE montant + date (rien n'est enregistré) ;
// 2) le visiteur vérifie / corrige, puis "Confirmer" appelle /lignes, qui ENREGISTRE.
// La machine propose, l'humain valide.

import { useState } from "react";
import { FichesAPI } from "../services/api";
import { aujourdhui } from "../constantes";

// Au-dessus de ce score de confiance OCR (0-100), on considère la lecture fiable (vert).
const SEUIL_CONFIANCE = 70;

// props : ficheId (la fiche concernée) et onAjout (fonction du parent).
//  - AVEC ficheId (écran Détail) : "Confirmer" enregistre la ligne, onAjout reçoit la fiche à jour.
//  - SANS ficheId (écran Nouvelle, fiche pas encore créée) : rien n'est envoyé, onAjout reçoit
//    la ligne confirmée { date, libelle, montant, justificatif } ; le parent l'enverra à la création.
export default function ScanRecu({ ficheId, onAjout }) {
  const [fichier, setFichier] = useState(null);
  const [proposition, setProposition] = useState(null);  // { montant, date, libelle, justificatif }
  const [confiance, setConfiance] = useState(0);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState(null);

  async function analyser() {
    setErreur(null);
    setEnCours(true);
    try {
      const { proposition: p, confiance: c } = await FichesAPI.analyser(ficheId, fichier);
      // Les champs non lus restent vides : le visiteur les complétera.
      // Une date lue dans le futur est forcément une erreur de lecture : on la laisse vide aussi.
      const date = p.date && p.date <= aujourdhui() ? p.date : "";
      setProposition({ montant: p.montant ?? "", date, libelle: "", justificatif: p.justificatif });
      setConfiance(c);
    } catch (err) {
      setErreur(err.message);  // ex. 503 si S3 n'est pas configuré
    } finally {
      setEnCours(false);
    }
  }

  async function confirmer(e) {
    e.preventDefault();
    setErreur(null);
    try {
      if (ficheId) {
        // La MÊME route que l'ajout manuel : les valeurs confirmées + la clé du reçu dans S3.
        const maj = await FichesAPI.ajouterLigne(ficheId, proposition);
        onAjout(maj);         // on prévient le parent (Detail) qui affiche la fiche à jour
      } else {
        onAjout(proposition); // le parent (Nouvelle) la garde en attente jusqu'à la création
      }
      setProposition(null);   // et on remet le scanner à zéro
      setFichier(null);
    } catch (err) {
      setErreur(err.message);
    }
  }

  // Vert si la valeur a été lue avec une bonne confiance, orange sinon ("à vérifier").
  const classe = (valeur) => (valeur !== "" && confiance >= SEUIL_CONFIANCE ? "sur" : "a-verifier");

  return (
    <div className="scan">
      <h3>📷 Scanner un reçu</h3>
      <div className="ligne-form">
        {/* accept="image/*" : sur mobile, propose directement l'appareil photo */}
        <input type="file" accept="image/*" capture="environment"
          onChange={(e) => { setFichier(e.target.files[0] || null); setProposition(null); }} />
        <button type="button" className="vert" disabled={!fichier || enCours} onClick={analyser}>
          {enCours ? "Lecture…" : "Analyser"}
        </button>
      </div>
      {enCours && <p className="discret">Le premier scan peut être long (téléchargement du modèle de français).</p>}
      {erreur && <p className="erreur">{erreur}</p>}

      {proposition && (
        <form className="proposition" onSubmit={confirmer}>
          <p className="discret">Proposition (à vérifier) — confiance de lecture : {confiance} %</p>
          <label className={classe(proposition.montant)}>
            Montant
            <input type="number" step="0.01" min="0.01" required value={proposition.montant}
              onChange={(e) => setProposition({ ...proposition, montant: e.target.value })} />
          </label>
          <label className={classe(proposition.date)}>
            Date
            <input type="date" required max={aujourdhui()} value={proposition.date}
              onChange={(e) => setProposition({ ...proposition, date: e.target.value })} />
          </label>
          <label className="a-verifier">
            Libellé
            <input required maxLength={100} placeholder="à compléter" value={proposition.libelle}
              onChange={(e) => setProposition({ ...proposition, libelle: e.target.value })} />
          </label>
          <button>Confirmer le frais</button>
        </form>
      )}
    </div>
  );
}
