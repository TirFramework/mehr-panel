import React, { useState } from "react";
import { Select } from "antd";
import { GlobalOutlined } from "@ant-design/icons";
import Config from "../constants/config";
import { LOCALE_DISPLAY_NAMES } from "../constants/locales";
import { useLanguage } from "../context/LanguageContext";
import { persistPanelLangOnServer } from "../lib/persistPanelLang";

/**
 * Compact locale picker — hidden when `MEHR_PANEL_LOCALES` lists only one code.
 * Query keys include `lang`, so after `changeLanguage` React Query refetches
 * general / sidebar / index / fields with the new locale.
 * Persist on the host first so server-localized payloads match.
 * @param {{ variant?: "header" | "settings" | "default" }} props
 */
export default function LanguageSwitcher({ variant = "default" }) {
  const { lang, changeLanguage, t } = useLanguage();
  const [saving, setSaving] = useState(false);
  const locales = Config.locales;

  const handleChange = async (newLang) => {
    if (newLang === lang) return;
    setSaving(true);
    try {
      await persistPanelLangOnServer(newLang);
      changeLanguage(newLang);
    } finally {
      setSaving(false);
    }
  };

  if (locales.length <= 1) {
    return null;
  }

  const className = [
    "language-switcher",
    variant === "header" && "language-switcher--header",
    variant === "settings" && "language-switcher--settings",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Select
      className={className}
      value={lang}
      onChange={handleChange}
      loading={saving}
      popupMatchSelectWidth={false}
      suffixIcon={<GlobalOutlined />}
      options={locales.map((code) => ({
        value: code,
        label: LOCALE_DISPLAY_NAMES[code] ?? code.toUpperCase(),
      }))}
      aria-label={t.LANGUAGE}
    />
  );
}