import React, { useEffect, useState } from "react";
import { getApiToken, API_TOKEN_CHANGED } from "./lib/authToken";
import { Outlet, useNavigate } from "react-router-dom";

import DefaultLayout from "./layouts/DefaultLayout";
import { isWebPushSupported, listenForWebPushMessages } from "./lib/webPush";
import Config from "./constants/config";
import { getNotificationApi } from "./lib/notificationService";

const PrivateRoute = () => {
  const navigate = useNavigate();
  const [auth, setAuth] = useState(() => getApiToken());

  useEffect(() => {
    const syncAuth = () => setAuth(getApiToken());
    window.addEventListener(API_TOKEN_CHANGED, syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener(API_TOKEN_CHANGED, syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  useEffect(() => {
    if (!Config.vapidPublicKey) {
      return;
    }

    let removeListener = () => {};
    let cancelled = false;

    (async () => {
      const supported = await isWebPushSupported();
      if (!supported || cancelled) {
        return;
      }

      removeListener = listenForWebPushMessages((payload) => {
        const title =
          payload?.notification?.title ||
          payload?.data?.title ||
          "Notification";
        const body =
          payload?.notification?.body || payload?.data?.body || "";
        const notify = getNotificationApi();
        if (notify) {
          notify.info({
            message: title,
            description: body,
            duration: 8,
          });
        }
      });
    })();

    return () => {
      cancelled = true;
      removeListener();
    };
  }, []);

  useEffect(() => {
    if (!auth) {
      navigate(`/${Config.prefix}/login?path=${window.location.pathname}`);
    }
  }, [auth, navigate]);

  if (!auth) {
    return null;
  }

  return (
    <DefaultLayout>
      <Outlet />
    </DefaultLayout>
  );
};

export default PrivateRoute;