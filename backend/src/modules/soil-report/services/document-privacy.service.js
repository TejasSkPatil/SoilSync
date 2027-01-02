const PII_LINE_PREFIX_REGEX =
  /^\s*(?:farmer\s*name|grower\s*name|applicant\s*name|owner\s*name|name\s*of\s*farmer|mobile(?:\s*no\.?|\s*number)?|phone(?:\s*no\.?|\s*number)?|tel|e-?mail|aadhaa?r(?:\s*no\.?|\s*number)?|pan(?:\s*no\.?)?|address|residential\s*address|village|taluka|tehsil|signature|qr\s*code)\s*[:\-]\s*.+$/i;

const EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const AADHAAR_REGEX = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;
const PHONE_REGEX = /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g;
const PAN_REGEX = /\b[A-Z]{5}\d{4}[A-Z]\b/g;

export function redactPiiText(input) {
  if (typeof input !== 'string' || !input) {
    return { text: input ?? '', redactedCount: 0 };
  }

  let redactedCount = 0;
  let text = input;

  if (PII_LINE_PREFIX_REGEX.test(text)) {
    const colonIdx = text.search(/[:\-]/);
    if (colonIdx !== -1) {
      redactedCount += 1;
      return {
        text: `${text.slice(0, colonIdx + 1)} [REDACTED_PII]`,
        redactedCount,
      };
    }
  }

  text = text.replace(EMAIL_REGEX, () => {
    redactedCount += 1;
    return '[REDACTED_EMAIL]';
  });
  text = text.replace(AADHAAR_REGEX, () => {
    redactedCount += 1;
    return '[REDACTED_ID]';
  });
  text = text.replace(PHONE_REGEX, () => {
    redactedCount += 1;
    return '[REDACTED_PHONE]';
  });
  text = text.replace(PAN_REGEX, () => {
    redactedCount += 1;
    return '[REDACTED_ID]';
  });

  return { text, redactedCount };
}
