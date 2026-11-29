import enUS from "antd/locale/en_US";
import deDE from "antd/locale/de_DE";
import faIR from "antd/locale/fa_IR";

export const LOCALE_META = {
  en: { dir: "ltr", antdLocale: enUS, dayjsLocale: "en" },
  de: { dir: "ltr", antdLocale: deDE, dayjsLocale: "de" },
  fa: { dir: "rtl", antdLocale: faIR, dayjsLocale: "fa" },
};

/** Native labels for the language switcher (not translated). */
export const LOCALE_DISPLAY_NAMES = {
  en: "English",
  de: "Deutsch",
  fa: "فارسی",
};

const BUILTIN_LOCALE_CODES = Object.keys(LOCALE_META);

/** Parse `MEHR_PANEL_LOCALES` (comma-separated), keeping only built-in codes. */
export function parseAvailableLocales(envValue) {
  const raw = (envValue ?? "en,de,fa").trim();
  const requested = raw
    .split(",")
    .map((code) => code.trim().toLowerCase())
    .filter(Boolean);
  const filtered = requested.filter((code) => BUILTIN_LOCALE_CODES.includes(code));
  return filtered.length ? filtered : ["en"];
}

export function resolveDefaultLang(defaultLang, availableLocales) {
  const normalized = (defaultLang || "en").trim().toLowerCase();
  if (availableLocales.includes(normalized)) return normalized;
  return availableLocales[0] ?? "en";
}

export const getLocaleMeta = (lang) => LOCALE_META[lang] ?? LOCALE_META.en;
