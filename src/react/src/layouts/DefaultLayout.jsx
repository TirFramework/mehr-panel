import React, { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";

import { Alert, Button, Col, Layout, Row, Space, Spin, Typography } from "antd";

import { LoadingOutlined } from "@ant-design/icons";
import Sidebar from "../blocks/Sidebar";
import TopHeader from "../blocks/TopHeader";
import Slot from "../components/Slot";
import { useIsFetching } from "@tanstack/react-query";
import { useAddPushToken, useGeneralQuery } from "../Request/index";
import useLocalStorage from "../hooks/useLocalStorage";
import { requestPushSubscription } from "../lib/webPush.js";
import Config from "../constants/config.js";
import { useLanguage } from "../context/LanguageContext";
import { hasStoredPanelLang } from "../lib/panelLang";

function DefaultLayout(props) {
  const addPushToken = useAddPushToken();
  const isFetching = useIsFetching();
  const [token, setToken] = useLocalStorage("panelPushSubscription");
  const [loading, setLoading] = useState(false);
  const { syncLanguage, t, lang } = useLanguage();

  const { data, ...generalQuery } = useGeneralQuery();

  // Backend locale applies when the user has not picked one in the language switcher
  useEffect(() => {
    if (hasStoredPanelLang()) return;
    if (data?.lang && data.lang !== lang) {
      syncLanguage(data.lang);
    }
  }, [data?.lang, lang, syncLanguage]);

  return (
    <>
      <div className={`flex panel-${Config.prefix}`}>
        {isFetching ? (
          <Spin
            className="isFetching"
            indicator={<LoadingOutlined style={{ fontSize: 24 }} spin />}
          />
        ) : (
          ""
        )}

        {generalQuery.isLoading ? (
          <>
            <Layout>
              <Layout.Content className="loading-container">
                <Spin size="large" />

                <Typography.Title level={3} className="loading-container__text">
                  {t.LOADING}
                </Typography.Title>
              </Layout.Content>
            </Layout>
          </>
        ) : generalQuery.isError ? (
          <Layout>
            <Layout.Content className="loading-container">
              <Typography.Title level={3} className="loading-container__text">
                {t.ERROR_TITLE}
              </Typography.Title>
            </Layout.Content>
          </Layout>
        ) : (
          <Layout>
            <TopHeader {...data} />
            <Layout>
              <Sidebar />
              <Layout.Content>
                <Slot name="LayoutBeforeContent" />
                <Outlet />
              </Layout.Content>
            </Layout>
          </Layout>
        )}
      </div>
      {!token.token && Config.vapidPublicKey && (
        <div className="panel-push-notification-confirm">
          <Alert
            showIcon={false}
            message={
              <>
                <div className="panel-push-notification-confirm__title">
                  {t.NOTIFICATIONS_PROMPT}
                </div>
                <Row justify={"end"}>
                  <Col>
                    <Space>
                      <Button
                        onClick={() => {
                          setToken({ token: "close" });
                        }}
                      >
                        {t.CLOSE}
                      </Button>
                      <Button
                        type="primary"
                        loading={loading}
                        onClick={() => {
                          setLoading(true);
                          requestPushSubscription()
                            .then((payload) => {
                              if (payload && payload.endpoint) {
                                addPushToken.mutate(payload, {
                                  onSuccess: () => {
                                    setToken({ token: payload.endpoint });
                                    setLoading(false);
                                  },
                                  onError: () => {
                                    setLoading(false);
                                  },
                                });
                              } else {
                                setLoading(false);
                              }
                            })
                            .catch(() => {
                              setLoading(false);
                            });
                        }}
                      >
                        {t.ENABLE}
                      </Button>
                    </Space>
                  </Col>
                </Row>
              </>
            }
            banner
          />
        </div>
      )}
    </>
  );
}

export default DefaultLayout;
