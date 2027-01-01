import { resolveLanguageCode } from './language.config.js';

export const PDF_LABELS = Object.freeze({
  en: {
    reportTitle: 'SoilSync Soil Analysis Report',
    soilMeasurements: 'Verified Soil Measurements',
    fertilizers: 'Recommended Fertilizer Products',
    warnings: 'Warnings & Limitations',
    generatedNote: 'Generated from verified soil snapshot.',
  },
  hi: {
    reportTitle: 'SoilSync मिट्टी विश्लेषण रिपोर्ट',
    soilMeasurements: 'सत्यापित मिट्टी मान',
    fertilizers: 'अनुशंसित उर्वरक उत्पाद',
    warnings: 'चेतावनियाँ और सीमाएँ',
    generatedNote: 'सत्यापित मिट्टी स्नैपशॉट से तैयार।',
  },
  mr: {
    reportTitle: 'SoilSync माती विश्लेषण अहवाल',
    soilMeasurements: 'पडताळलेली माती मूल्ये',
    fertilizers: 'शिफारस केलेली खते',
    warnings: 'सूचना आणि मर्यादा',
    generatedNote: 'पडताळलेल्या माती स्नॅपशॉटवरून तयार.',
  },
});

export function getPdfLabels(language) {
  return PDF_LABELS[resolveLanguageCode(language)];
}
