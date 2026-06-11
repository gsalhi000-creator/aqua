// backend/modules/rapport.js
const {
  chargerTanks,
  chargerPoissons,
  chargerFermes,
  chargerSensorHistory,
  chargerParametresEnv,
  chargerAlertes
} = require('./apiClient');

async function buildRapport() {
  const [tanks, poissonsMap, sensorsParTank, fermes, paramsEnv] = await Promise.all([
    chargerTanks(),
    chargerPoissons(),
    chargerSensorHistory(),
    chargerFermes(),
    chargerParametresEnv()
  ]);

  const sensorsMap = {};
  sensorsParTank.forEach(s => { sensorsMap[s.tankId] = s; });

  const fermesMap = {};
  fermes.forEach(f => { fermesMap[f.id] = f; });

  let rapport = `=== RAPPORT AQUACULTURE AGRI4.0 ===\n`;
  rapport += `Généré le : ${new Date().toLocaleString('fr-FR')}\n\n`;

  // ── Association explicite fermes → bassins ──
  rapport += `── ASSOCIATION FERMES → BASSINS ──\n`;
  fermes.forEach(f => {
    const bassinsDelaFerme = tanks.filter(t => t.farmId === f.id);
    rapport += `Ferme "${f.name}" (${f.location || '?'}) contient ${bassinsDelaFerme.length} bassin(s) : `;
    rapport += bassinsDelaFerme.length > 0
      ? bassinsDelaFerme.map(t => t.name).join(', ') + '\n'
      : 'aucun bassin assigné\n';
  });

  rapport += `\n── ÉTAT ACTUEL DES BASSINS ──\n`;

  for (const tank of tanks) {
    const sensors  = sensorsMap[tank.id] || {};
    const ferme    = fermesMap[tank.farmId];
    const poisson  = tank.fishIds?.length > 0 ? poissonsMap[tank.fishIds[0]] : null;
    const espece   = poisson ? (poisson.species || poisson.name) : 'Non assignée';

    rapport += `\nTANK: ${tank.name}\n`;
    rapport += `  Ferme       : ${ferme ? ferme.name + ' (' + ferme.location + ')' : '?'}\n`;
    rapport += `  Espèce      : ${espece}\n`;
    rapport += `  Volume      : ${tank.volume || '?'} L\n`;
    rapport += `  Localisation: ${tank.location || '?'}\n`;
    rapport += `  Mode        : ${tank.mode}\n`;
    rapport += `  Score santé : ${tank.score}/100\n`;
    rapport += `  Dernière mesure: ${sensors.timestamp || 'N/A'}\n`;

    // Valeurs capteurs
    const ignore = ['tankId', 'farmId', 'timestamp'];
    const capteurs = Object.entries(sensors).filter(([k]) => !ignore.includes(k));
    if (capteurs.length > 0) {
      rapport += `  Mesures capteurs:\n`;
      capteurs.forEach(([param, val]) => {
        rapport += `    - ${param}: ${val}\n`;
      });
    } else {
      rapport += `  Aucune mesure capteur disponible.\n`;
    }

    // Paramètres environnementaux configurés pour ce tank
    const paramsduTank = paramsEnv.filter(p => p.tankId === tank.id);
    if (paramsduTank.length > 0) {
      rapport += `  Seuils configurés:\n`;
      paramsduTank.forEach(p => {
        rapport += `    - ${p.parameterName}: min ${p.minValue}, max ${p.maxValue}, warning ±${p.warningMargin}\n`;
      });
    }

    // Seuils espèce
    if (poisson) {
      rapport += `  Seuils espèce (${espece}):\n`;
      rapport += `    - Température: ${poisson.minTemperature}–${poisson.maxTemperature}°C\n`;
      rapport += `    - pH: ${poisson.minPh}–${poisson.maxPh}\n`;
      rapport += `    - Oxygène: ${poisson.minOxygen}–${poisson.maxOxygen} mg/L\n`;
    }

    // Alertes actives
    try {
      const alertes = await chargerAlertes(tank.id);
      const actives = alertes.filter(a => a.status === 'ACTIVE');
      if (actives.length > 0) {
        rapport += `  ALERTES ACTIVES:\n`;
        actives.forEach(a => {
          rapport += `    - ${a.parameter}: ${a.value} (${a.type}) [min:${a.minValue}, max:${a.maxValue}]\n`;
        });
      } else {
        rapport += `  Aucune alerte active.\n`;
      }
    } catch (e) {
      rapport += `  Alertes non disponibles.\n`;
    }
  }

  // Résumé espèces
  const especes = Object.values(poissonsMap);
  if (especes.length > 0) {
    rapport += `\n── ESPÈCES RÉFÉRENCÉES ──\n`;
    especes.forEach(p => {
      rapport += `- ${p.species || p.name}: temp ${p.minTemperature}–${p.maxTemperature}°C, pH ${p.minPh}–${p.maxPh}, O2 ${p.minOxygen}–${p.maxOxygen} mg/L\n`;
    });
  }

  return rapport;
}

module.exports = { buildRapport };