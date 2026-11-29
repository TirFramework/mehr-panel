import Config from "../constants/config";

export const PANEL_LANG_STORAGE_KEY = "panelLang";

export function readStoredPanelLang() {
  try {
    const stored = window.localStorage.getItem(PANEL_LANG_STORAGE_KEY);
    const locales = Array.isArray(Config.locales) ? Config.locales : [];
    if (stored && locales.includes(stored)) {
      return stored;
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function writeStoredPanelLang(lang) {
  try {
    window.localStorage.setItem(PANEL_LANG_STORAGE_KEY, lang);
  } catch {
    /* ignore */
  }
}

export function hasStoredPanelLang() {
  return readStoredPanelLang() != null;
}