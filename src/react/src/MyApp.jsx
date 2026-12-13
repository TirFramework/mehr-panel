import React, { useCallback, useEffect, useMemo } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { App, ConfigProvider, theme, notification } from "antd";

import Custom from "./pages/Custom";
import DynamicPublicPage from "./pages/DynamicPublicPage";
import DefaultLogin from "./layouts/Login";
import NotFoundPage from "./pages/NotFoundPage";
import DefaultForgotPassword from "./pages/ForgotPassword";
import Settings from "./pages/Settings";

import PrivateRoute from "./PrivateRoute";
import PublicRoute from "./PublicRoute";

import { EditingProvider } from "./context/EditingContext";
import { useLanguage } from "./context/LanguageContext";
import { useTheme } from "./context/ThemeContext";
import { setNotificationApi } from "./lib/notificationService";
import { toAsciiDigits } from "./lib/helpers/localizedDigits";
import sharedTheme from "./theme/default";
import mergeTheme from "./theme/mergeTheme";

const { defaultAlgorithm, darkAlgorithm } = theme;

const themeOverrideModules = import.meta.glob("./theme/override.js", {
  eager: true,
});
const themeOverride =
  themeOverrideModules["./theme/override.js"]?.default ?? {};
const baseTheme = mergeTheme(sharedTheme, themeOverride);

const NotificationInitializer = () => {
  const { notification: notificationApi } = App.useApp();

  useEffect(() => {
    setNotificationApi(notificationApi);
  }, [notificationApi]);

  return null;
};

function MyApp() {
  const { dir, antdLocale, localizeDigits } = useLanguage();
  const { isDarkMode, antdToken } = useTheme();
  const notificationPlacement = dir === "rtl" ? "topLeft" : "topRight";

  useEffect(() => {
    notification.config({ placement: notificationPlacement });
  }, [notificationPlacement]);

  const runtimeTheme = mergeTheme(baseTheme, {
    token: {
      colorPrimary: antdToken.colorPrimary,
      colorInfo: antdToken.colorInfo,
      colorBgContainer: antdToken.colorBgContainer,
      colorBgLayout: antdToken.colorBgLayout,
    },
    components: antdToken.components || {},
  });

  const paginationItemRender = useCallback(
    (page, type, originalElement) => {
      if (type === "page") {
        return React.cloneElement(
          originalElement,
          originalElement.props,
          localizeDigits(page)
        );
      }
      return originalElement;
    },
    [localizeDigits]
  );

  const inputNumberLocaleProps = useMemo(
    () => ({
      formatter: (value) =>
        value === undefined || value === null || value === ""
          ? ""
          : localizeDigits(value),
      parser: (value) => {
        const cleaned = toAsciiDigits(value ?? "");
        if (cleaned === "") {
          return "";
        }
        const parsed = Number(cleaned);
        return Number.isNaN(parsed) ? cleaned : parsed;
      },
    }),
    [localizeDigits]
  );

  return (
    <ConfigProvider
      direction={dir}
      locale={antdLocale}
      pagination={{ itemRender: paginationItemRender }}
      inputNumber={inputNumberLocaleProps}
      theme={{
        ...runtimeTheme,
        algorithm: isDarkMode ? darkAlgorithm : defaultAlgorithm,
      }}
    >
      <App notification={{ placement: notificationPlacement }}>
        <NotificationInitializer />
        <EditingProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<PublicRoute />}>
              <Route
                path="/:panelName/login"
                element={
                  <DynamicPublicPage
                    pageName="Login"
                    DefaultComponent={DefaultLogin}
                  />
                }
              />
              <Route
                path="/:panelName/forgot-password"
                element={
                  <DynamicPublicPage
                    pageName="ForgotPassword"
                    DefaultComponent={DefaultForgotPassword}
                  />
                }
              />
            </Route>

            <Route element={<PrivateRoute />}>
              <Route
                path="/:panelName/settings"
                element={<Settings />}
              />
              <Route
                path="/:panelName/:pageModule/detail"
                element={<Custom type="detail" />}
              />
              <Route
                path="/:panelName/:pageModule/create-edit"
                element={<Custom type="create" />}
              />
              <Route
                path="/:panelName/:pageModule/list"
                element={<Custom type="list" />}
              />
              <Route
                path="/:panelName/:pageModule/table"
                element={<Custom type="table" />}
              />
              <Route
                path="/:panelName/:pageModule"
                element={<Custom type="index" />}
              />
            </Route>

            <Route
              path="*"
              element={<NotFoundPage />}
            />
          </Routes>


        </BrowserRouter>
        </EditingProvider>
      </App>
    </ConfigProvider>
  );
}

export default MyApp;
