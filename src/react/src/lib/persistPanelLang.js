import { putPanelLang } from "../api";
import { getApiToken } from "./authToken";

/**
 * Persist UI locale on the host API (logged-in users only).
 * Hosts should implement `PUT …/user-settings` with `{ panel_lang }` (see README).
 * Missing route (404) is ignored so local-only panels still work.
 */
export async function persistPanelLangOnServer(lang) {
  if (!getApiToken()) {
    return;
  }

  try {
    await putPanelLang(lang);
  } catch (error) {
    const status = error?.response?.status;
    if (status === 404 || status === 405 || status === 501) {
      return;
    }
    throw error;
  }
}