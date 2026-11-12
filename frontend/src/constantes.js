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

// Formate un montant en euros à la française : 74.3 → "74,30 €".
export function euros(n) {
  return (n ?? 0).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
}
