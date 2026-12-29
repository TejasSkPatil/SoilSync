export const QUESTIONNAIRE_SCHEMA_VERSION = '1.0';
export const MAX_AI_OPTIONAL_QUESTIONS = 4;
export const MAX_REPEATABLE_ENTRIES = 10;
export const MAX_TEXT_LENGTH = 200;

export const ACRE_TO_HECTARE = 0.40468564224;
export const HECTARE_TO_ACRE = 1 / ACRE_TO_HECTARE;
export const KG_TO_TONNE = 0.001;
export const TONNE_TO_KG = 1000;
export const QUINTAL_TO_KG = 100;

export const QUESTIONNAIRE_ERROR_CODES = {
  INVALID_SOIL_CONTEXT: 'INVALID_SOIL_CONTEXT',
  INVALID_QUESTION_ID: 'INVALID_QUESTION_ID',
  INVALID_ANSWER: 'INVALID_ANSWER',
  REQUIRED_ANSWER_MISSING: 'REQUIRED_ANSWER_MISSING',
  INVALID_QUANTITY: 'INVALID_QUANTITY',
  INVALID_UNIT: 'INVALID_UNIT',
  INVALID_DATE: 'INVALID_DATE',
  INCONSISTENT_ANSWERS: 'INCONSISTENT_ANSWERS',
  UNSUPPORTED_CROP: 'UNSUPPORTED_CROP',
  INVALID_FARM_AREA: 'INVALID_FARM_AREA',
  QUESTIONNAIRE_INCOMPLETE: 'QUESTIONNAIRE_INCOMPLETE',
  INVALID_SCHEMA_VERSION: 'INVALID_SCHEMA_VERSION',
};

export const INDIAN_STATES_AND_UTS = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];
