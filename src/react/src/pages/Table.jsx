import React from "react";
import useIndexPage from "../hooks/useIndexPage";
import IndexShell from "../blocks/IndexShell";
import IndexBody from "../blocks/IndexBody";
import NotFoundPage from "./NotFoundPage";

/**
 * Table view — rows in a data table (default IndexBody / IndexTableBody).
 * Route: /:panel/:pageModule/table
 *
 * Override: dynamic-pages/{module}/table.jsx
 */
function Table() {
  const index = useIndexPage();

  if (index.notFound) {
    return (
      <NotFoundPage status={index.loadErrorStatus || 404} embedded />
    );
  }

  return (
    <IndexShell index={index}>
      <IndexBody index={index} />
    </IndexShell>
  );
}

export default Table;
