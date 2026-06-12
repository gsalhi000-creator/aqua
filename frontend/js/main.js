// ─── Point d'entrée — initialisation au chargement ────────
window.addEventListener('load', () => {
  const backendInput = document.getElementById('backend-url');
  if (backendInput) {
    backendInput.value = backendUrl;
  }
  renderHistory();
  setTimeout(testConnection, 800);
});