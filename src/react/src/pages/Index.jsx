import React from "react";
import Config from "../constants/config";
import Table from "./Table";
import List from "./List";

/**
 * Module index URL (`/:panel/:pageModule`).
 * Picks table or list from `MEHR_PANEL_INDEX_VIEW` (default: table).
 *
 * Dedicated routes always work regardless of env:
 *   /:panel/:pageModule/table
 *   /:panel/:pageModule/list
 */
function Index(props) {
  if (Config.indexView === "list") {
    return <List {...props} />;
  }
  return <Table {...props} />;
}

export default Index;
