// components/Stats.jsx — l'écran "Statistiques", pour les deux rôles.
//   visiteur  → "Mes statistiques" : ses propres fiches ;
//   comptable → "Statistiques" : toutes les fiches, plus un classement par visiteur.
// Les chiffres viennent de GET /stats/tableau-de-bord ; c'est le SERVEUR qui choisit le périmètre.
// Les graphiques sont dessinés en HTML/CSS (pas de librairie) : une barre = une <div> dont la
// taille est un pourcentage du maximum.

import { useEffect, useState } from "react";
import { StatsAPI, getVisiteur } from "../services/api";
import { ETATS, euros } from "../constantes";

// "2026-11" → "nov." ; et l'année en plus pour janvier, pour qu'on voie où l'on change d'année.
function libelleMois(m, avecAnnee = false) {
  const d = new Date(`${m}-01T00:00:00`);
  return d.toLocaleDateString("fr-FR", avecAnnee ? { month: "long", year: "numeric" } : { month: "short" });
}

// Montant arrondi à l'euro pour les axes : 1234.5 → "1 235 €".
function eurosRond(n) {
  return n.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
}

// Un maximum "rond" pour l'axe (1, 2, 5 × 10ⁿ) : 1 730 → 2 000. Les graduations tombent juste.
function maxRond(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 5, 10].map((k) => k * p).find((x) => x >= v);
}

// ---- Une tuile de chiffre clé ----
function Tuile({ titre, valeur, detail }) {
  return (
    <div className="tuile">
      <span className="tuile-titre">{titre}</span>
      <span className="tuile-valeur">{valeur}</span>
      {detail && <span className="discret">{detail}</span>}
    </div>
  );
}

// ---- Colonnes empilées : forfait + hors forfait, par mois ----
function ColonnesParMois({ donnees }) {
  const [survol, setSurvol] = useState(null);  // index du mois survolé (pour l'infobulle)
  if (donnees.every((d) => d.forfait + d.horsForfait === 0))
    return <p className="discret">Aucun montant sur les 12 derniers mois.</p>;
  const max =maxRond(Math.max(...donnees.map((d) => d.forfait + d.horsForfait)));
  const graduations = [max, max / 2, 0];

  return (
    <div className="graphe-mois">
      <div className="legende">
        <span><i className="pastille serie-1" /> Forfait</span>
        <span><i className="pastille serie-2" /> Hors forfait</span>
      </div>
      <div className="zone-colonnes">
        {/* L'axe vertical : 3 graduations et leurs lignes de repère */}
        <div className="axe-y">
          {graduations.map((g) => <span key={g}>{eurosRond(g)}</span>)}
        </div>
        <div className="colonnes" onMouseLeave={() => setSurvol(null)}>
          {graduations.map((g) => (
            <div key={g} className="repere" style={{ bottom: `${(g / max) * 100}%` }} />
          ))}
          {donnees.map((d, i) => {
            const total = d.forfait + d.horsForfait;
            return (
              // La zone de survol est toute la colonne (plus large que la barre), pas seulement la barre.
              <div key={d.mois} className={`colonne ${survol === i ? "active" : ""}`}
                onMouseEnter={() => setSurvol(i)} onFocus={() => setSurvol(i)} tabIndex={0}
                aria-label={`${libelleMois(d.mois, true)} : ${euros(total)}`}>
                <div className="pile" style={{ height: `${(total / max) * 100}%` }}>
                  {d.horsForfait > 0 && <div className="segment serie-2" style={{ flexGrow: d.horsForfait }} />}
                  {d.forfait > 0 && <div className="segment serie-1" style={{ flexGrow: d.forfait }} />}
                </div>
                {survol === i && (
                  <div className={`infobulle ${i > donnees.length / 2 ? "gauche" : ""}`}>
                    <b>{libelleMois(d.mois, true)}</b>
                    <span><i className="pastille serie-1" /> Forfait <b>{euros(d.forfait)}</b></span>
                    <span><i className="pastille serie-2" /> Hors forfait <b>{euros(d.horsForfait)}</b></span>
                    <span className="infobulle-total">Total <b>{euros(total)}</b></span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="axe-x">
        {donnees.map((d) => <span key={d.mois}>{libelleMois(d.mois, d.mois.endsWith("-01"))}</span>)}
      </div>
      {/* Les mêmes chiffres en tableau : lisibles sans la couleur ni la souris */}
      <details className="vue-tableau">
        <summary>Voir les chiffres</summary>
        <table>
          <thead><tr><th>Mois</th><th className="nombre">Forfait</th><th className="nombre">Hors forfait</th><th className="nombre">Total</th></tr></thead>
          <tbody>
            {donnees.map((d) => (
              <tr key={d.mois}>
                <td>{libelleMois(d.mois, true)}</td>
                <td className="nombre">{euros(d.forfait)}</td>
                <td className="nombre">{euros(d.horsForfait)}</td>
                <td className="nombre">{euros(d.forfait + d.horsForfait)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

// ---- Barres horizontales : un libellé, une barre, une valeur (toujours écrite) ----
function Barres({ lignes }) {
  const max = Math.max(...lignes.map((l) => l.valeur), 0) || 1;
  if (lignes.every((l) => l.valeur === 0)) return <p className="discret">Aucune donnée pour l'instant.</p>;
  return (
    <ul className="barres">
      {lignes.map((l) => (
        <li key={l.cle} title={`${l.libelle} : ${l.texte}`}>
          <span className="barre-libelle">{l.libelle}</span>
          <span className="barre-piste">
            <span className="barre-remplie" style={{ width: `${(l.valeur / max) * 100}%` }} />
          </span>
          <span className="barre-valeur">{l.texte}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Stats() {
  const role = getVisiteur()?.role;
  const [stats, setStats] = useState(null);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    StatsAPI.tableauDeBord().then(setStats).catch((e) => setErreur(e.message));
  }, []);

  if (erreur) return <div className="banniere-erreur">{erreur}</div>;
  if (!stats) return <p>Chargement…</p>;

  const { kpi } = stats;
  const comptable = role === "comptable";

  return (
    <div>
      <h1>{comptable ? "Statistiques" : "Mes statistiques"}</h1>
      <p className="discret">
        {comptable ? "Toutes les fiches de tous les visiteurs." : "Vos fiches de frais uniquement."}
      </p>

      <div className="tuiles">
        <Tuile titre="Fiches" valeur={kpi.fiches} detail={`Moyenne : ${euros(kpi.moyenne)} / fiche`} />
        <Tuile titre="Total déclaré" valeur={euros(kpi.totalDeclare)} detail="Tous états confondus" />
        <Tuile titre="Total validé" valeur={euros(kpi.totalValide)} detail="Validé, mis en paiement ou remboursé" />
        {comptable
          ? <Tuile titre="À valider" valeur={kpi.aValider} detail="Fiches clôturées en attente" />
          : <Tuile titre="En cours de saisie" valeur={kpi.enCours} detail="Fiches pas encore clôturées" />}
      </div>

      <section className="carte">
        <h2>Montants par mois</h2>
        <p className="discret">12 derniers mois, montants déclarés (tous états).</p>
        <ColonnesParMois donnees={stats.parMois} />
      </section>

      <div className="deux-colonnes">
        <section className="carte">
          <h2>Répartition par type de frais</h2>
          <Barres lignes={stats.parType.map((t) => ({
            cle: t.code, libelle: t.libelle, valeur: t.total, texte: euros(t.total),
          }))} />
        </section>

        <section className="carte">
          <h2>Fiches par état</h2>
          <Barres lignes={stats.parEtat.map((e) => ({
            cle: e.etat, libelle: ETATS[e.etat], valeur: e.fiches,
            texte: `${e.fiches} · ${euros(e.total)}`,
          }))} />
        </section>
      </div>

      {comptable && stats.parVisiteur && (
        <section className="carte">
          <h2>Total déclaré par visiteur</h2>
          <Barres lignes={stats.parVisiteur.map((v, i) => ({
            cle: i, libelle: v.nom, valeur: v.total,
            texte: `${euros(v.total)} · ${v.fiches} fiche${v.fiches > 1 ? "s" : ""}`,
          }))} />
        </section>
      )}
    </div>
  );
}
