// components/Detail.jsx — Écran 3 : le détail d'une fiche, la saisie et les actions (chapitres 6.7 à 6.9).

import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { FichesAPI, BaremeAPI, getVisiteur } from "../services/api";
import { ETATS, euros, aujourdhui } from "../constantes";
import ScanRecu from "./ScanRecu";

const LIGNE_VIDE = { date: "", libelle: "", montant: "" };

// Transforme les lignes forfait [{codeType, quantite}] en objet { KM: 100, REP: 0, … } pour les champs.
function versQuantites(lignesForfait) {
  return Object.fromEntries(lignesForfait.map((l) => [l.codeType, l.quantite]));
}

export default function Detail() {
  const { id } = useParams();            // l'id vient de l'URL /fiches/:id
  const role = getVisiteur()?.role;
  const navigate = useNavigate();
  const [fiche, setFiche] = useState(null);
  const [bareme, setBareme] = useState([]);          // [{ code, libelle, montant, unite }]
  const [quantites, setQuantites] = useState({});    // { KM: 100, … } en cours de saisie
  const [ligne, setLigne] = useState(LIGNE_VIDE);    // le formulaire "frais hors forfait"
  const [erreur, setErreur] = useState(null);
  const [info, setInfo] = useState(null);

  // Au montage (et si l'id change) : on charge la fiche ET le barème en parallèle.
  useEffect(() => {
    Promise.all([FichesAPI.lire(id), BaremeAPI.lister()])
      .then(([f, b]) => {
        setFiche(f);
        setQuantites(versQuantites(f.lignesForfait));
        setBareme(b);
      })
      .catch((e) => setErreur(e.message));  // ex. 403 si ce n'est pas ta fiche (anti-IDOR)
  }, [id]);  // [id] = relancer si on passe d'une fiche à une autre

  // Factorise toutes les actions : appeler l'API, remplacer la fiche affichée par celle renvoyée.
  // L'API renvoie la fiche ENTIÈRE avec son total recalculé : le serveur reste la source de vérité.
  async function executer(appel, messageOk) {
    setErreur(null);
    setInfo(null);
    try {
      const maj = await appel();
      setFiche(maj);
      if (messageOk) setInfo(messageOk);
      return maj;
    } catch (err) {
      // 409 = l'état de la fiche ne permet pas l'action (chapitre 6.9).
      setErreur(err.status === 409 ? `Action impossible dans cet état : ${err.message}` : err.message);
    }
  }

  // Tant que l'API n'a pas répondu, fiche vaut null : lire fiche.mois planterait.
  if (erreur && !fiche) return <div className="banniere-erreur">{erreur}</div>;
  if (!fiche) return <p>Chargement…</p>;

  // Ces valeurs sont DÉRIVÉES de l'état : recalculées à chaque rendu, jamais stockées à part.
  const modifiable = fiche.etat === "CR" && role === "visiteur";
  const libelles = Object.fromEntries(bareme.map((t) => [t.code, t]));
  // Total forfait ESTIMÉ pendant la saisie (6.s) — l'officiel reste fiche.total, calculé par l'API.
  const estimeForfait = bareme.reduce((s, t) => s + (Number(quantites[t.code]) || 0) * t.montant, 0);

  // PUT /fiches/:id/forfait
  async function enregistrerForfait(e) {
    e.preventDefault();
    const lignesForfait = bareme.map((t) => ({ codeType: t.code, quantite: Number(quantites[t.code]) || 0 }));
    const maj = await executer(() => FichesAPI.majForfait(fiche._id, lignesForfait), "Forfaits enregistrés");
    if (maj) setQuantites(versQuantites(maj.lignesForfait));
  }

  // POST /fiches/:id/lignes
  async function ajouterLigne(e) {
    e.preventDefault();
    const maj = await executer(() => FichesAPI.ajouterLigne(fiche._id, ligne), "Frais ajouté");
    if (maj) setLigne(LIGNE_VIDE);  // on vide le formulaire seulement si l'ajout a réussi
  }

  // DELETE /fiches/:id — puis retour à la liste (la fiche n'existe plus).
  async function supprimerFiche() {
    if (!window.confirm(`Supprimer la fiche ${fiche.mois} ? Cette action est définitive.`)) return;
    setErreur(null);
    try {
      await FichesAPI.supprimer(fiche._id);
      navigate("/");
    } catch (err) {
      setErreur(err.message);
    }
  }

  // GET /fiches/:id/justificatif → lien S3 signé, valable 5 minutes.
  async function voirRecu(cle) {
    try {
      const { url } = await FichesAPI.justificatif(fiche._id, cle);
      window.open(url, "_blank", "noopener");
    } catch (err) {
      setErreur(err.message);
    }
  }

  return (
    <div>
      <p><Link to="/">← Retour aux fiches</Link></p>
      <h1>Fiche {fiche.mois} — {fiche.visiteur?.prenom} {fiche.visiteur?.nom}</h1>
      <p>
        État : <span className={`etat etat-${fiche.etat}`}>{ETATS[fiche.etat]}</span>
        {" · "}Total : <b>{euros(fiche.total)}</b>
      </p>
      {erreur && <div className="banniere-erreur">{erreur}</div>}
      {info && <div className="banniere-info">{info}</div>}

      <div className="deux-colonnes">
        {/* ---- Frais forfaitisés ---- */}
        <section className="carte">
          <h2>Frais forfaitisés</h2>
          <form onSubmit={enregistrerForfait}>
            {bareme.map((t) => (
              <label key={t.code} className="ligne-forfait">
                <span>{t.libelle} <small>({euros(t.montant)} / {t.unite})</small></span>
                <input
                  type="number" min="0" step="1"
                  value={quantites[t.code] ?? 0}
                  disabled={!modifiable}
                  // Copie de l'objet avec UNE clé changée : on ne mute jamais l'état (6.k).
                  onChange={(e) => setQuantites({ ...quantites, [t.code]: e.target.value })}
                />
              </label>
            ))}
            {modifiable && (
              <div className="pied">
                <span className="discret">Forfait estimé : {euros(estimeForfait)}</span>
                <button>Enregistrer</button>
              </div>
            )}
          </form>
        </section>

        {/* ---- Frais hors forfait ---- */}
        <section className="carte">
          <h2>Frais hors forfait</h2>
          {fiche.lignesHorsForfait.length === 0 && <p className="discret">Aucun frais hors forfait.</p>}
          <ul className="lignes">
            {fiche.lignesHorsForfait.map((l) => (
              <li key={l._id}>
                <span>{new Date(l.date).toLocaleDateString("fr-FR")} · {l.libelle} · <b>{euros(l.montant)}</b></span>
                <span>
                  {l.justificatif && <button className="lien" onClick={() => voirRecu(l.justificatif)}>reçu</button>}
                  {modifiable && (
                    <button className="lien danger"
                      onClick={() => executer(() => FichesAPI.supprimerLigne(fiche._id, l._id), "Frais supprimé")}>
                      supprimer
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>

          {modifiable && (
            <>
              <form className="ligne-form" onSubmit={ajouterLigne}>
                <input type="date" value={ligne.date} max={aujourdhui()} required
                  onChange={(e) => setLigne({ ...ligne, date: e.target.value })} />
                <input placeholder="libellé" value={ligne.libelle} required maxLength={100}
                  onChange={(e) => setLigne({ ...ligne, libelle: e.target.value })} />
                <input type="number" placeholder="montant" min="0.01" step="0.01" value={ligne.montant} required
                  onChange={(e) => setLigne({ ...ligne, montant: e.target.value })} />
                <button>+ Ajouter</button>
              </form>
              {/* Écran 5 : le scanner de reçu. Il nous rend la fiche à jour après confirmation. */}
              <ScanRecu ficheId={fiche._id} onAjout={(maj) => { setFiche(maj); setInfo("Frais ajouté depuis le reçu"); }} />
            </>
          )}
        </section>
      </div>

      {/* ---- Les actions : affichées selon l'ÉTAT et le RÔLE ----
           C'est du confort : la vraie protection est requireRole() côté API (403 sinon). */}
      <div className="actions">
        {fiche.etat === "CR" && role === "visiteur" && (
          <button onClick={() => executer(() => FichesAPI.cloturer(fiche._id), "Fiche clôturée")}>Clôturer la fiche</button>
        )}
        {fiche.etat === "CR" && role === "visiteur" && (
          <button className="lien danger" onClick={supprimerFiche}>Supprimer la fiche</button>
        )}
        {fiche.etat === "CL" && role === "comptable" && (
          <button className="vert" onClick={() => executer(() => FichesAPI.valider(fiche._id), "Fiche validée")}>Valider</button>
        )}
        {fiche.etat === "VA" && role === "comptable" && (
          <button onClick={() => executer(() => FichesAPI.payer(fiche._id), "Fiche mise en paiement")}>Mettre en paiement</button>
        )}
        {fiche.etat === "MP" && role === "comptable" && (
          <button onClick={() => executer(() => FichesAPI.rembourser(fiche._id), "Fiche remboursée")}>Marquer remboursée</button>
        )}
      </div>

      {/* ---- Historique des états : la traçabilité (qui, quand) ---- */}
      <section className="carte">
        <h2>Historique</h2>
        <ul className="lignes">
          {fiche.historiqueEtats.map((h, i) => (
            <li key={i}>
              <span>{ETATS[h.etat]}</span>
              <span className="discret">
                {h.par ? `${h.par.prenom} ${h.par.nom}` : "?"} · {new Date(h.date).toLocaleString("fr-FR")}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
