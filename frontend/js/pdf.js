// ─── Export PDF conversation (impression navigateur) ──────
function cleanBotText(text) {
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, '');
  text = text.replace(/&lt;think&gt;[\s\S]*?&lt;\/think&gt;/gi, '');
  text = text.replace(/#{1,3}\s*/g, '');
  text = text.replace(/\s*[-•]\s+/g, '\n• ');
  text = text.replace(/[ \t]{2,}/g, ' ').trim();
  return text;
}

function exportPDF() {
  const botMessages = msgTimestamps.filter(m => m.role === 'bot');
  if (botMessages.length === 0) {
    showToast('Aucune réponse à exporter', 'error');
    return;
  }

  const now     = new Date();
  const dateStr = now.toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const timeStr = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  const reponsesHTML = botMessages.map((m, i) => {
    const text = cleanBotText(stripHtml(m.html));
    return `
      <div class="pr-msg">
        <div class="pr-msg-header">
          <span class="pr-msg-num">Analyse ${i + 1}</span>
          <span class="pr-msg-time">${m.time}</span>
        </div>
        <div class="pr-msg-content">${text}</div>
      </div>
    `;
  }).join('');

  const report = document.getElementById('print-report');
  report.innerHTML = `
    <div class="pr-header">
      <div class="pr-header-left">
        <h1>Rapport de surveillance — Bassins aquacoles</h1>
        <p>agri4.o &mdash; Assistant IoT en temps réel</p>
      </div>
      <div class="pr-header-right">
        <strong>${dateStr}</strong><br>
        Généré à ${timeStr}
      </div>
    </div>
    <div class="pr-section-title">Résultats d'analyse</div>
    <div class="pr-messages">${reponsesHTML}</div>
    <div class="pr-footer">
      <span>agri4.o — Assistant Aquaculture</span>
      <span>Rapport généré le ${dateStr} à ${timeStr}</span>
    </div>
  `;

  window.print();
}

// ─── Rapport PDF professionnel (jsPDF) ────────────────────
async function genererRapportPDF() {
  if (!isConnected) {
    showToast('Connectez le backend avant de générer un rapport', 'error');
    return;
  }

  const btn = document.getElementById('btn-rapport');
  btn.disabled = true;
  btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg> Génération...';
  showToast('Génération du rapport...', '');

  try {
    const dataRes  = await fetch(backendUrl + '/api/data');
    const dataJson = await dataRes.json();

    // ── Clés correctes de l'API ──
    const tanks      = dataJson.tanks   || [];
    const poissonsMap = dataJson.poissons || {};

    // Construire derniere à partir des tanks réels
    const derniere = {};
    tanks.forEach(tank => {
      const poisson = tank.fishIds?.length > 0 ? poissonsMap[tank.fishIds[0]] : null;
      derniere[tank.id] = {
        ...tank,
        espece:   poisson ? (poisson.species || poisson.name) : 'Non assignée',
        _poisson: poisson
      };
    });

    // Espèces uniques
    const especes = [...new Set(
      Object.values(poissonsMap).map(p => p.species || p.name).filter(Boolean)
    )];

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const W = 210, H = 297;
    const C_BLEU   = [46, 110, 158];
    const C_TEAL   = [91, 184, 168];
    const C_GRIS   = [58, 74, 86];
    const C_GRIS_L = [238, 241, 244];
    const C_ROUGE  = [224, 82, 82];
    const C_VERT   = [82, 168, 124];
    const C_BLANC  = [255, 255, 255];
    const C_BG     = [248, 250, 252];

    const now      = new Date();
    const dateStr  = now.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
    const heureStr = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

    function pageHeader(doc, titre) {
      doc.setFillColor(...C_BLEU); doc.rect(0, 0, W, 16, 'F');
      doc.setFillColor(...C_TEAL); doc.rect(0, 15, W, 2, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...C_BLANC);
      doc.text(titre, 20, 10);
      doc.text(dateStr, W - 20, 10, { align: 'right' });
    }

    function pageFooter(doc, page, total) {
      doc.setFillColor(...C_GRIS_L); doc.rect(0, H - 12, W, 12, 'F');
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(...C_GRIS);
      doc.text('Agri4.0 — Rapport de surveillance aquacole — Confidentiel', 20, H - 5);
      doc.text('Page ' + page + ' / ' + total, W - 20, H - 5, { align: 'right' });
    }

    // ── PAGE 1 : Couverture ──
    doc.setFillColor(...C_BLEU); doc.rect(0, 0, W, 72, 'F');
    doc.setFillColor(...C_TEAL); doc.rect(0, 70, W, 3, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(24); doc.setTextColor(...C_BLANC);
    doc.text('RAPPORT DE SURVEILLANCE', W / 2, 32, { align: 'center' });
    doc.setFontSize(12); doc.setFont('helvetica', 'normal');
    doc.text('Systeme Aquaculture Agri4.0', W / 2, 44, { align: 'center' });
    doc.setFontSize(8.5); doc.setTextColor(180, 210, 235);
    doc.text('Genere le ' + dateStr + ' a ' + heureStr, W / 2, 58, { align: 'center' });
    doc.setFillColor(...C_BLANC); doc.rect(0, 73, W, H - 73, 'F');

    const nbBassins = tanks.length;
    const metrics = [
      { label: 'Bassins surveilles', val: String(nbBassins) },
      { label: 'Especes',            val: String(especes.length) },
      { label: 'Mesures totales',    val: String(tanks.length) }
    ];
    const mW = 40, mH = 30, mGap = 4;
    let mx = (W - (metrics.length * mW + (metrics.length - 1) * mGap)) / 2;
    metrics.forEach(m => {
      doc.setFillColor(248, 250, 252);
      doc.setLineWidth(0.6);
      doc.roundedRect(mx, 85, mW, mH, 3, 3, 'FD');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(20);
      doc.setTextColor(...C_BLEU);
      doc.text(m.val, mx + mW / 2, 101, { align: 'center' });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...C_GRIS);
      doc.text(m.label, mx + mW / 2, 109, { align: 'center' });
      mx += mW + mGap;
    });

    doc.setDrawColor(...C_GRIS_L); doc.setLineWidth(0.4);
    doc.line(20, 127, W - 20, 127);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(...C_BLEU);
    doc.text('ESPECES SURVEILLEES', 20, 136);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...C_GRIS);
    especes.forEach((esp, i) => {
      const col = i % 2 === 0 ? 20 : W / 2;
      const row = 144 + Math.floor(i / 2) * 8;
      doc.setFillColor(...C_TEAL); doc.circle(col + 2, row - 1.5, 1.2, 'F');
      doc.text(esp, col + 7, row);
    });
    doc.setFillColor(...C_GRIS_L); doc.rect(0, H - 14, W, 14, 'F');
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...C_GRIS);
    doc.text('Agri4.0 — Systeme de surveillance aquacole IoT', 20, H - 7);
    doc.text('Confidentiel — Usage interne uniquement', W - 20, H - 7, { align: 'right' });

    // ── PAGE 2 : État des bassins ──
    doc.addPage();
    pageHeader(doc, 'ETAT ACTUEL DES BASSINS');
    let y = 26;

    Object.entries(derniere).forEach(([id, tank]) => {
      if (y > H - 70) { doc.addPage(); pageHeader(doc, 'ETAT DES BASSINS (suite)'); y = 26; }

      const poisson = tank._poisson;

      // En-tête bassin
      doc.setFillColor(...C_BLEU);
      doc.roundedRect(14, y, W - 28, 10, 2, 2, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...C_BLANC);
      doc.text(
        'Bassin ' + (tank.name || id) +
        '   |   ' + (tank.espece || '-') +
        '   |   Volume : ' + (tank.volume || '-') + ' L',
        20, y + 7
      );
      y += 13;

      // Paramètres capteurs dynamiques (tout ce qui est dans le tank sauf les champs meta)
      const ignoredKeys = ['id', 'name', 'fishIds', 'farmId', 'espece', '_poisson', 'mode', 'score', 'location', 'volume'];
      const capteurs = Object.entries(tank).filter(([k]) => !ignoredKeys.includes(k));

      // Seuils espèce si disponibles
      function statusVal(val, mn, mx) {
        if (val === undefined || val === '' || val === null) return null;
        if (mn !== undefined && val < mn) return 'bas';
        if (mx !== undefined && val > mx) return 'eleve';
        return 'ok';
      }

      // Construire les lignes avec les données capteurs réelles
      const rows = capteurs.map(([param, val]) => {
        const valStr = (val !== undefined && val !== null) ? String(val) : 'N/A';

        // Seuils depuis l'espèce si disponibles
        let minVal, maxVal;
        if (poisson) {
          if (param.toLowerCase().includes('temp'))      { minVal = poisson.minTemperature; maxVal = poisson.maxTemperature; }
          else if (param.toLowerCase().includes('ph'))   { minVal = poisson.minPh;          maxVal = poisson.maxPh; }
          else if (param.toLowerCase().includes('oxyg') || param.toLowerCase().includes('oxygen')) { minVal = poisson.minOxygen; maxVal = poisson.maxOxygen; }
        }

        const rangeStr = (minVal !== undefined && maxVal !== undefined) ? `${minVal} - ${maxVal}` : '-';
        const st = statusVal(parseFloat(val), minVal, maxVal);
        const stStr = st === 'ok' ? 'Normal' : st === 'bas' ? 'Trop bas' : st === 'eleve' ? 'Trop eleve' : '-';

        return [param, valStr, rangeStr, stStr];
      });

      if (rows.length > 0) {
        doc.autoTable({
          head: [['Parametre', 'Valeur mesuree', 'Plage optimale', 'Statut']],
          body: rows,
          startY: y,
          margin: { left: 14, right: 14 },
          styles: { font: 'helvetica', fontSize: 8, cellPadding: 2.5, lineColor: [220, 228, 235], lineWidth: 0.3 },
          headStyles: { fillColor: C_GRIS_L, textColor: C_GRIS, fontStyle: 'bold', fontSize: 7.5 },
          columnStyles: {
            0: { cellWidth: 52 },
            1: { cellWidth: 40, halign: 'center' },
            2: { cellWidth: 50, halign: 'center' },
            3: { cellWidth: 28, halign: 'center', fontStyle: 'bold' }
          },
          alternateRowStyles: { fillColor: C_BG },
          didParseCell(data) {
            if (data.column.index === 3 && data.section === 'body') {
              const v = data.cell.raw;
              if (v === 'Normal')                              data.cell.styles.textColor = C_VERT;
              else if (v === 'Trop bas' || v === 'Trop eleve') data.cell.styles.textColor = C_ROUGE;
            }
          }
        });
        y = doc.lastAutoTable.finalY + 10;
      } else {
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...C_GRIS);
        doc.text('Aucune mesure capteur disponible.', 20, y + 6);
        y += 14;
      }
    });

    // Footers sur toutes les pages
    const total = doc.getNumberOfPages();
    for (let i = 1; i <= total; i++) { doc.setPage(i); pageFooter(doc, i, total); }

    doc.save('rapport_agri4o_' + now.toISOString().slice(0, 10) + '.pdf');
    showToast('Rapport téléchargé avec succès', 'success');

  } catch (err) {
    console.error(err);
    showToast('Erreur lors de la génération du rapport', 'error');
  }

  btn.disabled = false;
  btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> Rapport PDF';
}