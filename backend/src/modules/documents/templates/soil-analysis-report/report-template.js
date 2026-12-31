import PDFDocument from 'pdfkit';
import { BRAND_COLORS, PDF_PAGE_CONFIG } from '../../document.constants.js';

function safeText(value, fallback = 'Not specified') {
  if (value === null || value === undefined) return fallback;
  const str = String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  return str.length > 0 ? str : fallback;
}

function formatNum(value, decimals = 2) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'N/A';
  return Number(value.toFixed(decimals)).toString();
}

function formatDate(isoOrDate) {
  if (!isoOrDate) return 'Not specified';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return 'Not specified';
  return d.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}

function statusColors(status) {
  switch (status) {
    case 'ready':
      return { bg: BRAND_COLORS.lightGreen, fg: BRAND_COLORS.primaryGreen, label: 'READY' };
    case 'needs_review':
      return { bg: BRAND_COLORS.warningBg, fg: BRAND_COLORS.earthBrown, label: 'NEEDS REVIEW' };
    case 'unsupported_crop':
    case 'insufficient_data':
    case 'validation_failed':
      return { bg: BRAND_COLORS.errorBg, fg: BRAND_COLORS.error, label: String(status).toUpperCase().replace(/_/g, ' ') };
    default:
      return { bg: '#F1F5F9', fg: BRAND_COLORS.secondaryText, label: safeText(status, 'UNKNOWN').toUpperCase() };
  }
}

export function renderSoilAnalysisPdfBuffer({
  reportId,
  title,
  analyzedAt,
  generatedAt = new Date(),
  snapshot,
  versions = {},
  isDemo = false,
}) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: PDF_PAGE_CONFIG.size,
      margins: {
        top: PDF_PAGE_CONFIG.marginTop,
        bottom: PDF_PAGE_CONFIG.marginBottom,
        left: PDF_PAGE_CONFIG.marginLeft,
        right: PDF_PAGE_CONFIG.marginRight,
      },
      bufferPages: true,
      info: {
        Title: safeText(title, 'SoilSync Soil Analysis Report'),
        Author: 'SoilSync Agronomic Platform',
        Subject: `Soil Analysis & Fertilizer Recommendation Report (${safeText(reportId, 'Draft')})`,
      },
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width - PDF_PAGE_CONFIG.marginLeft - PDF_PAGE_CONFIG.marginRight;
    const maxY = doc.page.height - PDF_PAGE_CONFIG.marginBottom;

    function ensureSpace(requiredHeight) {
      if (doc.y + requiredHeight > maxY) {
        doc.addPage();
        return true;
      }
      return false;
    }

    function drawDetail(title, text) {
      const layout = { width: pageWidth, lineGap: 2 };
      const height = doc.font('Helvetica-Bold').fontSize(10).heightOfString(title, layout)
        + doc.font('Helvetica').fontSize(9).heightOfString(text, layout);
      ensureSpace(height + 14);
      doc.fillColor(BRAND_COLORS.primaryGreen).font('Helvetica-Bold').fontSize(10)
        .text(title, PDF_PAGE_CONFIG.marginLeft, doc.y, layout);
      doc.fillColor(BRAND_COLORS.primaryText).font('Helvetica').fontSize(9)
        .text(text, PDF_PAGE_CONFIG.marginLeft, doc.y, layout);
      doc.moveDown(0.8);
    }

    function drawSectionTitle(heading) {
      ensureSpace(36);
      doc.moveDown(0.5);
      const y = doc.y;
      doc.rect(PDF_PAGE_CONFIG.marginLeft, y, 4, 16).fill(BRAND_COLORS.primaryGreen);
      doc
        .fillColor(BRAND_COLORS.primaryText)
        .font('Helvetica-Bold')
        .fontSize(12)
        .text(heading, PDF_PAGE_CONFIG.marginLeft + 10, y + 1);
      doc.y = y + 22;
    }

    function drawTable({ headers, colWidths, rows }) {
      const cellPadX = 6;
      const cellPadY = 5;

      function drawHeaderRow() {
        const headerHeight = 22;
        ensureSpace(headerHeight + 20);
        const startY = doc.y;
        let x = PDF_PAGE_CONFIG.marginLeft;
        doc.rect(x, startY, pageWidth, headerHeight).fill(BRAND_COLORS.primaryGreen);
        doc.fillColor(BRAND_COLORS.white).font('Helvetica-Bold').fontSize(8.5);
        for (let i = 0; i < headers.length; i += 1) {
          doc.text(headers[i], x + cellPadX, startY + 6, {
            width: colWidths[i] - cellPadX * 2,
            lineBreak: false,
            ellipsis: true,
          });
          x += colWidths[i];
        }
        doc.y = startY + headerHeight;
      }

      drawHeaderRow();

      for (let r = 0; r < rows.length; r += 1) {
        const row = rows[r];
        doc.font('Helvetica').fontSize(8.5);
        let maxCellHeight = 18;
        for (let i = 0; i < row.length; i += 1) {
          const h = doc.heightOfString(safeText(row[i], '-'), {
            width: colWidths[i] - cellPadX * 2,
          });
          if (h + cellPadY * 2 > maxCellHeight) {
            maxCellHeight = h + cellPadY * 2;
          }
        }

        if (doc.y + maxCellHeight > maxY) {
          doc.addPage();
          drawHeaderRow();
        }

        const rowY = doc.y;
        const bg = r % 2 === 1 ? BRAND_COLORS.background : BRAND_COLORS.white;
        doc.rect(PDF_PAGE_CONFIG.marginLeft, rowY, pageWidth, maxCellHeight).fill(bg);
        doc
          .rect(PDF_PAGE_CONFIG.marginLeft, rowY, pageWidth, maxCellHeight)
          .strokeColor(BRAND_COLORS.border)
          .lineWidth(0.5)
          .stroke();

        let x = PDF_PAGE_CONFIG.marginLeft;
        doc.fillColor(BRAND_COLORS.primaryText).font('Helvetica').fontSize(8.5);
        for (let i = 0; i < row.length; i += 1) {
          doc.text(safeText(row[i], '-'), x + cellPadX, rowY + cellPadY, {
            width: colWidths[i] - cellPadX * 2,
          });
          x += colWidths[i];
        }
        doc.y = rowY + maxCellHeight;
      }
      doc.moveDown(0.5);
    }

    // --- HEADER ---
    const headerTop = PDF_PAGE_CONFIG.marginTop;
    // Vector leaf logo mark
    doc.save();
    doc
      .circle(PDF_PAGE_CONFIG.marginLeft + 14, headerTop + 14, 14)
      .fill(BRAND_COLORS.primaryGreen);
    doc
      .path(
        `M ${PDF_PAGE_CONFIG.marginLeft + 9} ${headerTop + 19} C ${PDF_PAGE_CONFIG.marginLeft + 9} ${headerTop + 11}, ${PDF_PAGE_CONFIG.marginLeft + 18} ${headerTop + 8}, ${PDF_PAGE_CONFIG.marginLeft + 20} ${headerTop + 9} C ${PDF_PAGE_CONFIG.marginLeft + 20} ${headerTop + 17}, ${PDF_PAGE_CONFIG.marginLeft + 14} ${headerTop + 21}, ${PDF_PAGE_CONFIG.marginLeft + 9} ${headerTop + 19} Z`
      )
      .fill(BRAND_COLORS.lightGreen);
    doc.restore();

    doc
      .fillColor(BRAND_COLORS.primaryGreen)
      .font('Helvetica-Bold')
      .fontSize(15)
      .text('SoilSync', PDF_PAGE_CONFIG.marginLeft + 36, headerTop + 2);
    doc
      .fillColor(BRAND_COLORS.secondaryText)
      .font('Helvetica')
      .fontSize(8.5)
      .text('Personalized Soil Health & Nutrient Management Summary', PDF_PAGE_CONFIG.marginLeft + 36, headerTop + 19);

    const badge = statusColors(snapshot?.status);
    const badgeWidth = 108;
    const badgeX = PDF_PAGE_CONFIG.marginLeft + pageWidth - badgeWidth;
    doc.roundedRect(badgeX, headerTop + 2, badgeWidth, 20, 4).fill(badge.bg);
    doc
      .fillColor(badge.fg)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(badge.label, badgeX, headerTop + 8, { width: badgeWidth, align: 'center' });

    doc.y = headerTop + 36;
    doc
      .fillColor(BRAND_COLORS.primaryText)
      .font('Helvetica-Bold')
      .fontSize(14)
      .text('Soil Analysis & Fertilizer Recommendation Report', PDF_PAGE_CONFIG.marginLeft, doc.y);

    doc
      .fillColor(BRAND_COLORS.secondaryText)
      .font('Helvetica')
      .fontSize(9)
      .text(
        `Title: ${safeText(title)}   |   Report ID: ${safeText(reportId, 'Unsaved Draft')}   |   Analyzed: ${formatDate(analyzedAt)}   |   Generated: ${formatDate(generatedAt)}`
      );

    doc
      .moveTo(PDF_PAGE_CONFIG.marginLeft, doc.y + 6)
      .lineTo(PDF_PAGE_CONFIG.marginLeft + pageWidth, doc.y + 6)
      .strokeColor(BRAND_COLORS.primaryGreen)
      .lineWidth(1.2)
      .stroke();
    doc.y += 14;

    // --- EXECUTIVE SUMMARY: FARM INFO ---
    const farm = snapshot?.farmSummary || {};
    const area = farm.area || {};
    const loc = farm.location || {};
    const locationStr = [loc.village, loc.district, loc.state].filter(Boolean).join(', ') || 'Not specified';
    const areaStr = area.value && area.unit
      ? area.acres
        ? `${area.value} ${area.unit} (${formatNum(area.acres)} acres / ${formatNum(area.hectares)} ha)`
        : `${area.value} ${area.unit} (${formatNum(area.hectares)} ha)`
      : 'Not specified';

    drawSectionTitle('Farm & Executive Summary');

    const boxY = doc.y;
    doc.roundedRect(PDF_PAGE_CONFIG.marginLeft, boxY, pageWidth, 64, 4).fill(BRAND_COLORS.background);
    doc
      .roundedRect(PDF_PAGE_CONFIG.marginLeft, boxY, pageWidth, 64, 4)
      .strokeColor(BRAND_COLORS.border)
      .lineWidth(0.7)
      .stroke();

    const col1X = PDF_PAGE_CONFIG.marginLeft + 10;
    const col2X = PDF_PAGE_CONFIG.marginLeft + pageWidth / 2 + 6;
    doc.fillColor(BRAND_COLORS.primaryText).font('Helvetica').fontSize(9);
    doc.text(`Crop: ${safeText(farm.crop)}`, col1X, boxY + 9);
    doc.text(`Growth Stage: ${safeText(farm.cropStage)}`, col1X, boxY + 24);
    doc.text(`Farm Area: ${areaStr}`, col1X, boxY + 39);

    doc.text(`Location: ${locationStr}`, col2X, boxY + 9, { width: pageWidth / 2 - 16 });
    doc.text(`Season: ${safeText(farm.season)}`, col2X, boxY + 24);
    doc.text(`Irrigation: ${safeText(farm.irrigationMethod)}`, col2X, boxY + 39);
    doc.y = boxY + 72;

    // Prominent Warnings if any
    const warnings = snapshot?.warnings || [];
    if (warnings.length > 0) {
      for (const w of warnings) {
        const msg = `${safeText(w.code, 'NOTICE')}: ${safeText(w.message)}`;
        const h = doc.heightOfString(msg, { width: pageWidth - 20 }) + 12;
        ensureSpace(h + 4);
        const wy = doc.y;
        doc.roundedRect(PDF_PAGE_CONFIG.marginLeft, wy, pageWidth, h, 4).fill(BRAND_COLORS.warningBg);
        doc
          .fillColor(BRAND_COLORS.earthBrown)
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .text(msg, PDF_PAGE_CONFIG.marginLeft + 10, wy + 6, { width: pageWidth - 20 });
        doc.y = wy + h + 5;
      }
    }

    // --- DETAILED SOIL ANALYSIS ---
    // --- FERTILIZER RECOMMENDATIONS ---
    const fertilizers = snapshot?.agronomy?.fertilizers || [];
    const aiPlan = !isDemo && snapshot?.provenance?.selectionSource === 'gemini';
    drawSectionTitle(aiPlan ? 'Gemini fertilizer proposal · estimates for review' : 'Fertilizer Application Plan');
    if (aiPlan) {
      for (const item of fertilizers) {
        const heading = `${item.fertilizerName} (${item.grade}) - ${item.totalFieldKg} kg for this field`;
        drawDetail(heading, [
          `${item.kgPerHectare} kg/ha | ${item.kgPerAcre} kg/acre`,
          item.reason, 'Timing - ' + item.timing, item.method && 'Method - ' + item.method,
        ].filter(Boolean).join('\n'));
      }
      if (!fertilizers.length) doc.text('Gemini could not estimate a reliable quantity from these readings.');
    } else if (!snapshot?.actionable || fertilizers.length === 0) {
      doc
        .fillColor(BRAND_COLORS.earthBrown)
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text('No actionable fertilizer dosages are approved for this report status.');
      doc.moveDown(0.5);
    } else {
      const fertRows = fertilizers.map((f) => [
        safeText(f.fertilizerName || f.name || f.productName),
        safeText(f.grade || f.npkRatio, '-'),
        `${formatNum(f.kgPerAcre ?? f.perAcreKg)} kg/ac (${formatNum(f.kgPerHectare ?? f.perHectareKg)} kg/ha)`,
        `${formatNum(f.totalFieldKg ?? f.fieldTotalKg)} kg`,
        safeText(f.stage || f.timing, 'As scheduled'),
      ]);
      drawTable({
        headers: ['Product', 'Grade', 'Rate', 'Field Total', 'Stage'],
        colWidths: [130, 65, 130, 75, pageWidth - 400],
        rows: fertRows,
      });

      // Purchasing summary if bag counts exist
      const bagged = fertilizers.filter((f) => f.bagsRequired !== null && f.bagsRequired !== undefined);
      if (bagged.length > 0) {
        drawSectionTitle('Purchasing Summary (Confirmed Bag Weights)');
        drawTable({
          headers: ['Product', 'Required (kg)', 'Bag Size', 'Whole Bags', 'Purchased (kg)'],
          colWidths: [145, 90, 80, 85, pageWidth - 400],
          rows: bagged.map((f) => [
            safeText(f.fertilizerName || f.name || f.productName),
            formatNum(f.totalFieldKg ?? f.fieldTotalKg),
            `${formatNum(f.bagWeightKg, 0)} kg`,
            String(f.bagsRequired),
            formatNum(f.bagsRequired * f.bagWeightKg),
          ]),
        });
        doc
          .fillColor(BRAND_COLORS.secondaryText)
          .font('Helvetica-Oblique')
          .fontSize(8)
          .text(
            'Note: Whole bags purchased may exceed the required field application quantity. Do not increase application rates to use leftover fertilizer.'
          );
        doc.moveDown(0.4);
      }
    }

    drawSectionTitle('Verified Soil Measurements');
    const measurements = snapshot?.soilAnalysis?.measurements || [];
    const classifications = snapshot?.soilAnalysis?.classifications || [];
    const classMap = new Map(classifications.map((c) => [c.key, c]));

    if (measurements.length === 0) {
      doc
        .fillColor(BRAND_COLORS.secondaryText)
        .font('Helvetica')
        .fontSize(9)
        .text('No verified soil measurements were recorded in this snapshot.');
    } else {
      const soilRows = measurements.map((m) => {
        const cls = classMap.get(m.key);
        const val = m?.measurement?.value ?? m?.value;
        const unit = m?.measurement?.unit ?? m?.unit ?? '';
        const source = m?.userCorrected ? 'User Corrected' : safeText(m?.source || m?.measurement?.source, 'Lab Report');
        return [
          safeText(m.label || m.key),
          val === null || val === undefined ? 'Not Measured' : formatNum(val, 2),
          safeText(unit, '-'),
          safeText(cls?.classification, 'Unclassified'),
          source,
        ];
      });
      drawTable({
        headers: ['Parameter', 'Measured Value', 'Unit', 'Status', 'Source'],
        colWidths: [140, 90, 75, 105, pageWidth - 410],
        rows: soilRows,
      });
    }

    // --- NUTRIENT REQUIREMENTS ---
    const reqs = snapshot?.agronomy?.nutrientRequirements;
    const credits = snapshot?.agronomy?.nutrientCredits || reqs?.previousCredits;
    const organic = snapshot?.agronomy?.organicCredits;
    const remaining = snapshot?.agronomy?.remainingNutrients || reqs?.remaining;
    const baseline = reqs?.baseline || reqs;

    if (snapshot?.actionable && baseline && remaining) {
      drawSectionTitle('Nutrient Requirement & Credits (kg/ha)');
      const nCred = (credits?.N ?? credits?.n ?? 0) + (organic?.N ?? organic?.n ?? 0);
      const pCred = (credits?.P2O5 ?? credits?.p2o5 ?? 0) + (organic?.P2O5 ?? organic?.p2o5 ?? 0);
      const kCred = (credits?.K2O ?? credits?.k2o ?? 0) + (organic?.K2O ?? organic?.k2o ?? 0);

      drawTable({
        headers: ['Nutrient', 'Baseline / Adjusted', 'Total Credits', 'Remaining Need', 'Unit'],
        colWidths: [130, 115, 100, 105, pageWidth - 450],
        rows: [
          ['Nitrogen (N)', formatNum(baseline.N ?? baseline.n), formatNum(nCred), formatNum(remaining.N ?? remaining.n), 'kg/ha'],
          ['Phosphorus (P2O5)', formatNum(baseline.P2O5 ?? baseline.p2o5), formatNum(pCred), formatNum(remaining.P2O5 ?? remaining.p2o5), 'kg/ha'],
          ['Potassium (K2O)', formatNum(baseline.K2O ?? baseline.k2o), formatNum(kCred), formatNum(remaining.K2O ?? remaining.k2o), 'kg/ha'],
        ],
      });
    }

    // --- APPLICATION SCHEDULE ---
    const schedule = snapshot?.agronomy?.applicationSchedule || [];
    if (snapshot?.actionable && schedule.length > 0) {
      drawSectionTitle('Stage-Wise Application Schedule');
      drawTable({
        headers: ['Stage', 'Timing', 'Products & Quantities', 'Method'],
        colWidths: [95, 110, 190, pageWidth - 395],
        rows: schedule.map((s) => {
          const items = s.products || s.applications;
          return [
            safeText(s.stageName || s.stage),
            safeText(s.timingDescription || s.timing),
            Array.isArray(items)
              ? items.map((a) => `${a.productName || a.product}: ${formatNum(a.totalFieldKg ?? a.fieldTotalKg)} kg`).join('; ')
              : safeText(s.productsSummary, '-'),
            safeText(s.method, 'Soil application'),
          ];
        }),
      });
    }

    // --- EXPLANATION & GUIDANCE ---
    const explanation = snapshot?.explanation || {};
    drawSectionTitle('Agronomic Explanation & Guidance');
    doc
      .fillColor(BRAND_COLORS.secondaryText)
      .font('Helvetica')
      .fontSize(8)
      .text(
        `Source: ${isDemo ? 'Synthetic sample' : explanation.source === 'gemini' ? 'Gemini AI' : 'Deterministic Agronomic Template'}   |   Prompt Version: ${safeText(explanation.promptVersion, '1.0')}`
      );
    doc.moveDown(0.3);
    doc
      .fillColor(BRAND_COLORS.primaryText)
      .font('Helvetica')
      .fontSize(9.5)
      .text(safeText(explanation.summary, 'No summary available.'), { width: pageWidth });

    const keyPoints = explanation.keyActions || explanation.precautions || [];
    if (Array.isArray(keyPoints) && keyPoints.length > 0) {
      doc.moveDown(0.3);
      for (const item of keyPoints) {
        ensureSpace(16);
        doc.font('Helvetica').fontSize(9).text(`• ${safeText(item)}`, { width: pageWidth - 10, indent: 8 });
      }
    }

    if (explanation.sections?.length) {
      for (const [index, insight] of explanation.soilInsights.entries()) {
        const row = measurements[index];
        if (row?.key !== insight.factId) continue;
        const label = row.key === 'ph' ? 'pH' : row.key.replaceAll('_', ' ');
        drawDetail(`${label} - ${row.qualifier || ''}${row.value ?? '-'} ${row.unit || ''} ${row.basis || ''}`, insight.explanation);
      }
      for (const section of explanation.sections) drawDetail(section.title, section.text);
    }

    // --- REFERENCES & VERSIONS ---
    drawSectionTitle('Calculation Provenance & References');
    const guideline = snapshot?.agronomy?.guideline;
    doc
      .fillColor(BRAND_COLORS.primaryText)
      .font('Helvetica')
      .fontSize(8.5)
      .text(
        isDemo ? 'Demonstration data' : aiPlan ? `Gemini model: ${safeText(snapshot.provenance.geminiModel)}` : `Guideline: ${safeText(guideline?.name || versions.agriculturalGuideline)}   |   Engine Version: ${safeText(versions.calculationEngine || snapshot?.provenance?.engineVersion)}   |   ML Status: ${safeText(snapshot?.machineLearning?.status)}`
      );

    const refs = snapshot?.references || [];
    for (const ref of refs) {
      ensureSpace(16);
      const refLine = `${safeText(ref.publisher || ref.institution, 'Agricultural Source')}: ${safeText(ref.title || ref.publication)}${ref.year ? ` (${ref.year})` : ''}`;
      doc.fillColor(BRAND_COLORS.secondaryText).fontSize(8).text(`- ${refLine}`, { width: pageWidth });
    }

    // --- STAMP FOOTERS & OPTIONAL DEMO WATERMARK ON ALL PAGES ---
    const range = doc.bufferedPageRange();
    const advisory = aiPlan
      ? 'AI estimates can be wrong. Confirm products and rates with a local agronomist before applying fertilizer.'
      : snapshot?.actionable
      ? 'This report is based on the supplied soil measurements, farming information, and applicable agricultural guidelines. Consult a qualified local agricultural professional when field conditions are uncertain.'
      : 'This report contains soil analysis information only. A validated fertilizer application plan is unavailable.';

    for (let i = 0; i < range.count; i += 1) {
      doc.switchToPage(range.start + i);
      // Temporarily zero bottom margin so footer text never triggers an extra blank page break
      const prevBottomMargin = doc.page.margins.bottom;
      doc.page.margins.bottom = 0;

      if (isDemo) {
        doc.save();
        doc.rotate(-35, { origin: [doc.page.width / 2, doc.page.height / 2] });
        doc
          .fillColor('#DC2626')
          .opacity(0.12)
          .font('Helvetica-Bold')
          .fontSize(26)
          .text('DEMONSTRATION — NOT FOR FIELD APPLICATION', 40, doc.page.height / 2 - 20, {
            align: 'center',
            width: doc.page.width - 80,
          });
        doc.restore();
      }

      const footerY = doc.page.height - 46;
      doc
        .moveTo(PDF_PAGE_CONFIG.marginLeft, footerY - 4)
        .lineTo(PDF_PAGE_CONFIG.marginLeft + pageWidth, footerY - 4)
        .strokeColor(BRAND_COLORS.border)
        .lineWidth(0.5)
        .stroke();

      doc
        .fillColor(BRAND_COLORS.secondaryText)
        .font('Helvetica')
        .fontSize(7)
        .text(advisory, PDF_PAGE_CONFIG.marginLeft, footerY, {
          width: pageWidth - 135,
        });

      doc
        .fillColor(BRAND_COLORS.primaryGreen)
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .text(
          `${safeText(reportId, 'Draft')}  |  Page ${i + 1} of ${range.count}`,
          PDF_PAGE_CONFIG.marginLeft + pageWidth - 130,
          footerY + 4,
          { width: 130, align: 'right', lineBreak: false }
        );

      doc.page.margins.bottom = prevBottomMargin;
    }

    doc.end();
  });
}
