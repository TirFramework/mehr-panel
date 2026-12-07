import React from "react";
import { Card, Col, Row, Switch, Typography, Space } from "antd";
import {
  CheckOutlined,
  BulbOutlined,
  BgColorsOutlined,
  FormOutlined,
  GlobalOutlined,
} from "@ant-design/icons";
import { useTheme } from "../context/ThemeContext";
import { useLanguage } from "../context/LanguageContext";
import LanguageSwitcher from "../components/LanguageSwitcher";
import Config from "../constants/config";

function InputStylePreview({ styleId }) {
  return (
    <div
      className={`input-style-preview input-style-preview--${styleId}`}
      aria-hidden="true"
    >
      <div className="input-style-preview__field">
        <span className="input-style-preview__label">Name</span>
        <span className="input-style-preview__box">Tester</span>
      </div>
    </div>
  );
}

export default function Settings() {
  const { t } = useLanguage();
  const {
    themes,
    themeId,
    setThemeId,
    isDarkMode,
    setDarkMode,
    inputStyles,
    inputStyleId,
    setInputStyleId,
  } = useTheme();
  const showLanguage = Config.locales.length > 1;

  return (
    <div className="panel-settings">
      <div className="panel-settings__intro">
        <Typography.Title level={3} className="panel-settings__title">
          <BgColorsOutlined /> {t.SETTINGS_TITLE}
        </Typography.Title>
        <Typography.Paragraph type="secondary" className="panel-settings__desc">
          {t.SETTINGS_DESC}
        </Typography.Paragraph>
      </div>

      <Row gutter={[16, 16]} className="panel-settings__prefs">
        <Col xs={24} md={showLanguage ? 12 : 24}>
          <Card className="panel-settings__mode-card" bordered={false}>
            <Row justify="space-between" align="middle" gutter={[16, 12]}>
              <Col>
                <Space align="start" size={12}>
                  <span className="panel-settings__mode-icon">
                    <BulbOutlined />
                  </span>
                  <div>
                    <Typography.Text strong>{t.SETTINGS_APPEARANCE}</Typography.Text>
                    <div>
                      <Typography.Text type="secondary">
                        {isDarkMode ? t.SETTINGS_DARK_MODE : t.SETTINGS_LIGHT_MODE}
                      </Typography.Text>
                    </div>
                  </div>
                </Space>
              </Col>
              <Col>
                <Switch
                  checked={isDarkMode}
                  onChange={setDarkMode}
                  checkedChildren={t.SETTINGS_DARK}
                  unCheckedChildren={t.SETTINGS_LIGHT}
                />
              </Col>
            </Row>
          </Card>
        </Col>

        {showLanguage ? (
          <Col xs={24} md={12}>
            <Card className="panel-settings__mode-card" bordered={false}>
              <Row justify="space-between" align="middle" gutter={[16, 12]}>
                <Col>
                  <Space align="start" size={12}>
                    <span className="panel-settings__mode-icon">
                      <GlobalOutlined />
                    </span>
                    <div>
                      <Typography.Text strong>{t.LANGUAGE}</Typography.Text>
                      <div>
                        <Typography.Text type="secondary">
                          {t.SETTINGS_LANGUAGE_DESC}
                        </Typography.Text>
                      </div>
                    </div>
                  </Space>
                </Col>
                <Col>
                  <LanguageSwitcher variant="settings" />
                </Col>
              </Row>
            </Card>
          </Col>
        ) : null}
      </Row>

      <Typography.Title level={5} className="panel-settings__section-title">
        {t.SETTINGS_THEMES}
      </Typography.Title>

      <Row gutter={[16, 16]} className="panel-settings__themes">
        {themes.map((theme) => {
          const selected = theme.id === themeId;
          const mode = isDarkMode ? theme.dark : theme.light;
          const primary = mode.css["--mp-primary"];
          const sidebar = mode.css["--mp-sidebar"];
          const headerTo = mode.css["--mp-header-to"];

          return (
            <Col xs={24} sm={12} md={8} lg={6} key={theme.id}>
              <button
                type="button"
                className={`theme-card${selected ? " theme-card--active" : ""}`}
                onClick={() => setThemeId(theme.id)}
                aria-pressed={selected}
              >
                <div
                  className="theme-card__preview"
                  style={{
                    background: `linear-gradient(135deg, ${sidebar} 0%, ${headerTo} 100%)`,
                  }}
                >
                  <span
                    className="theme-card__dot"
                    style={{ background: primary }}
                  />
                  <div className="theme-card__swatches">
                    {theme.swatches.map((color) => (
                      <span
                        key={color}
                        className="theme-card__swatch"
                        style={{ background: color }}
                      />
                    ))}
                  </div>
                  {selected && (
                    <span className="theme-card__check">
                      <CheckOutlined />
                    </span>
                  )}
                </div>
                <div className="theme-card__meta">
                  <Typography.Text strong>
                    {t[theme.nameKey] || theme.id}
                  </Typography.Text>
                </div>
              </button>
            </Col>
          );
        })}
      </Row>

      <Typography.Title
        level={5}
        className="panel-settings__section-title panel-settings__section-title--spaced"
      >
        <FormOutlined /> {t.SETTINGS_INPUT_STYLES}
      </Typography.Title>
      <Typography.Paragraph type="secondary" className="panel-settings__section-desc">
        {t.SETTINGS_INPUT_STYLES_DESC}
      </Typography.Paragraph>

      <Row gutter={[16, 16]} className="panel-settings__input-styles">
        {inputStyles.map((style) => {
          const selected = style.id === inputStyleId;
          return (
            <Col xs={24} sm={12} md={8} lg={8} xl={6} key={style.id}>
              <button
                type="button"
                className={`theme-card input-style-card${
                  selected ? " theme-card--active" : ""
                }`}
                onClick={() => setInputStyleId(style.id)}
                aria-pressed={selected}
              >
                <div className="input-style-card__preview">
                  <InputStylePreview styleId={style.id} />
                  {selected && (
                    <span className="theme-card__check">
                      <CheckOutlined />
                    </span>
                  )}
                </div>
                <div className="theme-card__meta">
                  <Typography.Text strong>
                    {t[style.nameKey] || style.id}
                  </Typography.Text>
                  <div>
                    <Typography.Text type="secondary" className="input-style-card__desc">
                      {t[style.descKey]}
                    </Typography.Text>
                  </div>
                </div>
              </button>
            </Col>
          );
        })}
      </Row>
    </div>
  );
}
