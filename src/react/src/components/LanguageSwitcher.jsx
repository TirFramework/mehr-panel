import React, { useState } from "react";
import { Select } from "antd";
import { GlobalOutlined } from "@ant-design/icons";
import { useQueryClient } from "@tanstack/react-query";
import Config from "../constants/config";
import { LOCALE_DISPLAY_NAMES } from "../constants/locales";
import { useLanguage } from "../context/LanguageContext";
import { persistPanelLangOnServer } from "../lib/persistPanelLang";

/**
 * Compact locale picker — hidden when `MEHR_PANEL_LOCALES` lists only one code.
 * @param {{ variant?: "header" | "settings" | "default" }} props
 */
export default function LanguageSwitcher({ variant = "default" }) {
  const queryClient = useQueryClient();
  const { lang, changeLanguage, t } = useLanguage();
  const [saving, setSaving] = useState(false);
  const locales = Config.locales;

  const handleChange = async (newLang) => {
    changeLanguage(newLang);
    setSaving(true);
    try {
      await persistPanelLangOnServer(newLang);
      await queryClient.invalidateQueries({ queryKey: ["general"] });
      await queryClient.invalidateQueries({ queryKey: ["sidebar"] });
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