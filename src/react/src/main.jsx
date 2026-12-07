import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { notification } from "antd";
import responseErrorHandler from "./lib/helpers/responseErrorHandler";

import MyApp from "./MyApp";
import { LanguageProvider } from "./context/LanguageContext";
import { ThemeProvider } from "./context/ThemeContext";
import { getNotificationApi } from "./lib/notificationService";

import "./assets/index.css";
// Optional: copy assets/custom.css.sample → custom.css
import.meta.glob("./assets/custom.css", { eager: true });

const root = ReactDOM.createRoot(document.getElementById("root"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 1000 * 60 * 60 * 24,
      retry: false,
      retryOnMount: false,
      refetchOnMount: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
    mutations: {
      onError: (err) => {
        const error = responseErrorHandler(err);
        const notify = getNotificationApi() || notification;
        notify.error({
          message: error.message,
          duration: error.duration,
          description: error.description,
        });
      },
    },
  },
});

console.log(`TIRDAD ABBASI AND MEHRDAD ABBASI`);

root.render(
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <ThemeProvider>
        <MyApp />
        {import.meta.env.DEV && (
          <ReactQueryDevtools initialIsOpen={false} />
        )}
      </ThemeProvider>
    </LanguageProvider>
  </QueryClientProvider>
);
