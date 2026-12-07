import { parseAvailableLocales, resolveDefaultLang } from "./locales";
import { readPanelSetting } from "../lib/panelEnv";

const path = window.location.pathname; // "/panelName/pageModule"
const parts = path.split("/");
const panelName = parts[1];

const env = import.meta.env;

const localesRaw = readPanelSetting(
  "locales",
  env.MEHR_PANEL_LOCALES,
  "en,de,fa",
);
const availableLocales = parseAvailableLocales(localesRaw);

function parseDynamicPages() {
  try {
    const raw = import.meta.env.MEHR_PANEL_DYNAMIC_PAGES;
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** Index URL view: `table` (default) | `list`. Empty / unknown → table. */
function parseIndexView() {
  const raw = readPanelSetting("indexView", env.MEHR_PANEL_INDEX_VIEW, "table")
    .trim()
    .toLowerCase();
  return raw === "list" ? "list" : "table";
}

const Config = {
  locales: availableLocales,
  defaultLang: resolveDefaultLang(
    readPanelSetting("defaultLang", env.MEHR_PANEL_DEFAULT_LANG, "en"),
    availableLocales,
  ),
  apiBaseUrl: readPanelSetting(
    "apiBaseUrl",
    env.MEHR_PANEL_API_BASE_URL,
    "/api/v1",
  ),
  storage: readPanelSetting("storage", env.MEHR_PANEL_API_STORAGE, "/storage"),
  tinyemcApiKey: readPanelSetting("tinyemcApiKey", env.MEHR_PANEL_TINYEMC),
  prefix: panelName,
  panelVersion: "12.8.91",
  interactionCharacter: readPanelSetting(
    "interactionCharacter",
    env.MEHR_PANEL_INTERACTION_CHARACTER,
    "id",
  ),
  indexView: parseIndexView(),
  vapidPublicKey: readPanelSetting(
    "vapidPublicKey",
    env.MEHR_PANEL_VAPID_PUBLIC_KEY,
  ).trim(),
  dynamicPages: parseDynamicPages(),
};

export default Config;

export const defaultFilter = {
  current: 1,
  pageSize: 15,
  total: 0,
  search: null,
  filters: {},
  sorter: {},
};
