// ─── Point d'entrée — initialisation au chargement ────────
window.addEventListener('load', () => {
  renderHistory();
  setTimeout(testConnection, 800);
});