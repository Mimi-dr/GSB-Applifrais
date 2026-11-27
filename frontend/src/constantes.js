// constantes.js — les libellés affichés pour chaque code d'état.
// La base stocke un code court ("CL") ; l'écran affiche un libellé lisible ("Clôturée").
// Changer un libellé ici ne touche ni la base ni l'API.
export const ETATS = {
  CR: "Créée",
  CL: "Clôturée",
  VA: "Validée",
  MP: "Mise en paiement",
  RB: "Remboursée",
};

// Une note de frais porte sur des dépenses déjà faites : ces deux valeurs servent de "max"
// aux champs de date. En heure LOCALE (toISOString donnerait l'heure UTC, décalée la nuit).
// aujourdhui() → "2026-11-27" ; moisCourant() → "2026-11".
export function aujourdhui() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function moisCourant() {
  return aujourdhui().slice(0, 7);
}

// Formate un montant en euros à la française : 74.3 → "74,30 €".
export function euros(n) {
  return (n ?? 0).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
}
