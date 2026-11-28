import React, { Suspense } from "react";
import { useParams } from "react-router-dom";
import { Skeleton } from "antd";
import Detail from "./Detail";
import Create from "./Create";
import Index from "./Index";
import List from "./List";
import Table from "./Table";
import Config from "../constants/config";
import { getLazyDynamicPage } from "../lib/resolveDynamicPage";

const getFallbackComponent = (type) => {
  if (type === "create") return Create;
  if (type === "detail") return Detail;
  if (type === "list") return List;
  if (type === "table") return Table;
  if (type === "index") return Index;
  return Index;
};

const pageFallback = (
  <div>
    <Skeleton.Input active={true} className="w-full mb-6" />
  </div>
);

const Custom = ({ type, ...props }) => {
  const { panelName, pageModule } = useParams();

  if (!pageModule) {
    const FallbackComponent = getFallbackComponent(type);
    return <FallbackComponent {...props} />;
  }

  let DynamicPage = getLazyDynamicPage(pageModule, type, panelName);
  let renderType = type;

  // Index URL with no index.jsx → use env view (table|list) override if any
  if (!DynamicPage && type === "index") {
    const viewType = Config.indexView === "list" ? "list" : "table";
    DynamicPage = getLazyDynamicPage(pageModule, viewType, panelName);
    renderType = viewType;
  }

  if (!DynamicPage) {
    const FallbackComponent = getFallbackComponent(type);
    return <FallbackComponent {...props} />;
  }

  return (
    <Suspense fallback={pageFallback}>
      <DynamicPage type={renderType} {...props} />
    </Suspense>
  );
};

export default Custom;
