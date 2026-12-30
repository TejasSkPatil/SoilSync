import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateUnifiedRecommendation } from '../backend/src/modules/recommendations/recommendation-orchestrator.js';
import { generateSoilReportPdfBuffer } from '../backend/src/modules/documents/providers/pdf.provider.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outDir = path.resolve(__dirname, '../docs/pdf/samples');
fs.mkdirSync(outDir, { recursive: true });

const syntheticContext = {
  crop: { type: 'maize', stage: 'pre_sowing' },
  farm: {
    area: { value: 2.5, unit: 'acres' },
    location: { state: 'Maharashtra', district: 'Pune', village: 'Sample Village' },
    season: 'kharif',
  },
  irrigation: { method: 'drip', waterAvailability: 'adequate' },
  soil: {
    selectedSampleIndex: 1,
    verifiedParameters: [
      { key: 'nitrogen', label: 'Nitrogen', measurement: { value: 210, unit: 'kg/ha', basis: 'available' } },
      { key: 'phosphorus', label: 'Phosphorus', measurement: { value: 18, unit: 'kg/ha', basis: 'available' } },
      { key: 'potassium', label: 'Potassium', measurement: { value: 190, unit: 'kg/ha', basis: 'available' } },
      { key: 'ph', label: 'Soil pH', measurement: { value: 6.8, unit: 'pH' } },
      { key: 'organicCarbon', label: 'Organic Carbon', measurement: { value: 0.62, unit: '%' } },
    ],
  },
  previousFertilizer: { applied: false, products: [] },
  organicManure: { applied: false, materials: [] },
  dataQuality: { questionnaireComplete: true },
};

const recommendation = await generateUnifiedRecommendation(syntheticContext);
const pdfBuffer = await generateSoilReportPdfBuffer({
  reportId: 'SS-DEMO-SAMPLE01',
  title: 'Synthetic Maize Demonstration Report',
  analyzedAt: new Date().toISOString(),
  snapshot: recommendation,
  isDemo: true,
});

const outPath = path.join(outDir, 'SoilSync_Sample_Demonstration_Report.pdf');
fs.writeFileSync(outPath, pdfBuffer);
console.log(`Generated sample PDF: ${outPath} (${pdfBuffer.length} bytes)`);
