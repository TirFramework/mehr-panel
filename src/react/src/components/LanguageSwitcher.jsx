import React from "react";
import { Select } from "antd";
import { GlobalOutlined } from "@ant-design/icons";
import Config from "../constants/config";
import { LOCALE_DISPLAY_NAMES } from "../constants/locales";
import { useLanguage } from "../context/LanguageContext";

/**
 * Compact locale picker — hidden when `MEHR_PANEL_LOCALES` lists only one code.
 * @param {{ variant?: "header" | "default" }} props
 */
export default function LanguageSwitcher({ variant = "default" }) {
  const { lang, changeLanguage, t } = useLanguage();
  const locales = Config.locales;

  if (locales.length <= 1) {
    return null;
  }

  const className = [
    "language-switcher",
    variant === "header" && "language-switcher--header",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Select
      className={className}
      value={lang}
      onChange={changeLanguage}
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