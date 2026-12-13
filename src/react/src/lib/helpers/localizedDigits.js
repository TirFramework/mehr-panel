const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const EASTERN_ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Persian (fa) UI uses Eastern Arabic-Indic digits; other langs use ASCII. */
export function usesPersianDigits(lang) {
  return lang === "fa";
}

/** Convert Persian / Eastern-Arabic digits to ASCII 0-9. */
export function toAsciiDigits(value) {
  if (value === undefined || value === null) {
    return "";
  }

  return String(value).replace(/[۰-۹٠-٩]/g, (ch) => {
    const persianIndex = PERSIAN_DIGITS.indexOf(ch);
    if (persianIndex >= 0) {
      return String(persianIndex);
    }
    const arabicIndex = EASTERN_ARABIC_DIGITS.indexOf(ch);
    if (arabicIndex >= 0) {
      return String(arabicIndex);
    }
    return ch;
  });
}

/** Convert ASCII digits to Persian digits. */
export function toPersianDigits(value) {
  if (value === undefined || value === null) {
    return "";
  }

  return String(value).replace(/\d/g, (digit) => PERSIAN_DIGITS[digit]);
}

/**
 * Locale-aware digit display: Persian digits for `fa`, ASCII otherwise.
 * Always normalizes mixed scripts first.
 */
export function localizeDigits(value, lang) {
  if (value === undefined || value === null) {
    return value;
  }

  const ascii = toAsciiDigits(value);
  return usesPersianDigits(lang) ? toPersianDigits(ascii) : ascii;
}

/** Format a count/number with locale grouping and correct digit script. */
export function formatLocalizedCount(value, lang) {
  if (value === undefined || value === null || value === "") {
    return "";
  }

  const numeric = Number(toAsciiDigits(value));
  if (!Number.isFinite(numeric)) {
    return localizeDigits(value, lang);
  }

  const locale = usesPersianDigits(lang) ? "fa-IR" : "en-US";
  return numeric.toLocaleString(locale);
}
