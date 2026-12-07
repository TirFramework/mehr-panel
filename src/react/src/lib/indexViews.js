/**
 * Saved index views from GET /mehr-panel.
 *
 * Feature is enabled only when the response includes a `views` key.
 * Supported shapes:
 *   views: { [module]: View[] }
 *   views: View[]   (each may include `module`)
 *
 * View fields used by the panel:
 *   { id?, name, color, filters?, search?, sorter?, columns? }
 * `columns` = fieldName[]. Pagination (current / pageSize) is never stored.
 */

export function hasIndexViewsFeature(general) {
  return !!general && Object.prototype.hasOwnProperty.call(general, "views");
}

export function getModuleViews(general, pageModule) {
  if (!hasIndexViewsFeature(general)) {
    return [];
  }

  const raw = general.views;
  if (raw == null) return [];

  if (Array.isArray(raw)) {
    return raw.filter((v) => v && (!v.module || v.module === pageModule));
  }

  if (typeof raw === "object") {
    const list = raw[pageModule];
    return Array.isArray(list) ? list.filter(Boolean) : [];
  }

  return [];
}

export function viewKey(view, index = 0) {
  if (view == null) return `view-${index}`;
  if (view.id != null && view.id !== "") return String(view.id);
  if (view.name) return `name:${view.name}:${index}`;
  return `view-${index}`;
}

/** Remove one view from a general.views payload (keyed or flat). */
export function removeModuleView(general, pageModule, key) {
  const prev = general && typeof general === "object" ? { ...general } : {};
  const raw = prev.views;
  const matches = (view, index) => viewKey(view, index) === String(key);

  if (Array.isArray(raw)) {
    return {
      ...prev,
      views: raw.filter(
        (v, i) =>
          !(
            matches(v, i) &&
            (!v?.module || v.module === pageModule)
          )
      ),
    };
  }

  const keyed =
    raw && typeof raw === "object" && !Array.isArray(raw) ? { ...raw } : {};
  const list = Array.isArray(keyed[pageModule]) ? keyed[pageModule] : [];
  keyed[pageModule] = list.filter((v, i) => !matches(v, i));

  return { ...prev, views: keyed };
}

/** Snapshot of table state that belongs in a saved view (no pagination). */
export function buildViewPayload({
  pageModule,
  name,
  color,
  pagination,
  columns,
}) {
  const fieldNames = (Array.isArray(columns) ? columns : [])
    .map((col) => col?.fieldName)
    .filter(Boolean);

  return {
    module: pageModule,
    name,
    color,
    filters: pagination?.filters && typeof pagination.filters === "object"
      ? pagination.filters
      : {},
    search: pagination?.search ?? null,
    sorter:
      pagination?.sorter && typeof pagination.sorter === "object"
        ? pagination.sorter
        : {},
    columns: fieldNames,
  };
}
