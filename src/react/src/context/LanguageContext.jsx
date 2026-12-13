import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import dayjs from "dayjs";
import "dayjs/locale/fa";
import "dayjs/locale/de";
import Config from "../constants/config";
import { getLocaleMeta } from "../constants/locales";
import {
  readStoredPanelLang,
  writeStoredPanelLang,
} from "../lib/panelLang";
import {
  formatLocalizedCount,
  localizeDigits,
  toAsciiDigits,
  usesPersianDigits,
} from "../lib/helpers/localizedDigits";
import { allTranslations, getT } from "./translations";

const LanguageContext = createContext();

function resolveInitialLang() {
  const locales = Array.isArray(Config.locales) ? Config.locales : ["en"];
  const stored = readStoredPanelLang();
  const candidate = (stored ?? Config.defaultLang ?? "en").trim().toLowerCase();
  if (locales.includes(candidate) && allTranslations[candidate]) {
    return candidate;
  }
  const fallback = locales.find((code) => allTranslations[code]) ?? "en";
  return fallback;
}

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => resolveInitialLang());
  const [t, setT] = useState(() => getT(resolveInitialLang()));

  const setTranslations = (newTranslations) => {
    const updatedLangTranslations = {
      ...allTranslations[lang],
      ...newTranslations,
    };
    setT(updatedLangTranslations);
  };

  const syncLanguage = useCallback((newLang) => {
    if (!allTranslations[newLang] || !Config.locales.includes(newLang)) {
      return;
    }

    setLang(newLang);
    setT(allTranslations[newLang]);
  }, []);

  const changeLanguage = useCallback(
    (newLang) => {
      if (!allTranslations[newLang] || !Config.locales.includes(newLang)) {
        return;
      }

      writeStoredPanelLang(newLang);
      syncLanguage(newLang);
    },
    [syncLanguage]
  );

  const localeMeta = useMemo(() => getLocaleMeta(lang), [lang]);
  const persianDigits = usesPersianDigits(lang);

  const localizeDigitsForLang = useCallback(
    (value) => localizeDigits(value, lang),
    [lang]
  );

  const formatCount = useCallback(
    (value) => formatLocalizedCount(value, lang),
    [lang]
  );

  useEffect(() => {
    document.documentElement.dir = localeMeta.dir;
    document.documentElement.lang = lang;
    dayjs.locale(localeMeta.dayjsLocale || "en");
  }, [lang, localeMeta.dir, localeMeta.dayjsLocale]);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        dir: localeMeta.dir,
        antdLocale: localeMeta.antdLocale,
        usesPersianDigits: persianDigits,
        localizeDigits: localizeDigitsForLang,
        formatCount,
        toAsciiDigits,
        t,
        changeLanguage,
        syncLanguage,
        setTranslations,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
