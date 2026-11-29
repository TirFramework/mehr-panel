/** @typedef {Record<string, string | undefined>} PanelRuntimeConfig */

const RUNTIME_KEY = "__MEHR_PANEL_CONFIG__";

/** Laravel-injected config from `dashboard.blade.php` (highest priority). */
export function getRuntimePanelConfig() {
  if (typeof window === "undefined") {
    return null;
  }
  const value = window[RUNTIME_KEY];
  return value && typeof value === "object" ? /** @type {PanelRuntimeConfig} */ (value) : null;
}

/**
 * Resolve a panel setting: Laravel runtime → `MEHR_PANEL_*` in `.env` (Vite).
 * @param {string} runtimeKey camelCase key in `config('mehr-panel.frontend')`
 * @param {string | undefined} envValue `import.meta.env.MEHR_PANEL_*`
 * @param {string} [defaultValue]
 */
export function readPanelSetting(runtimeKey, envValue, defaultValue = "") {
  const runtime = getRuntimePanelConfig();
  const fromRuntime = runtime?.[runtimeKey];
  if (fromRuntime != null) {
    if (Array.isArray(fromRuntime)) {
      const joined = fromRuntime
        .map((v) => String(v).trim())
        .filter(Boolean)
        .join(",");
      if (joined !== "") {
        return joined;
      }
    } else if (String(fromRuntime).trim() !== "") {
      return String(fromRuntime).trim();
    }
  }
  if (envValue != null && String(envValue).trim() !== "") {
    return String(envValue).trim();
  }
  return defaultValue;
}