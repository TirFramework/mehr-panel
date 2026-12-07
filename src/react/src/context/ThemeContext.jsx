import React, {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import presets, {
  DEFAULT_THEME_ID,
  MODE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  getActiveThemeMode,
  getThemePreset,
} from "../theme/presets";
import inputStyles, {
  DEFAULT_INPUT_STYLE_ID,
  INPUT_STYLE_STORAGE_KEY,
  getInputStyle,
} from "../theme/inputStyles";

const ThemeContext = createContext(null);

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore quota / private mode */
  }
}

function resolveInitialThemeId() {
  const stored = readJson(THEME_STORAGE_KEY, null);
  const id = stored?.id ?? DEFAULT_THEME_ID;
  return getThemePreset(id).id;
}

function resolveInitialDarkMode() {
  const stored = readJson(MODE_STORAGE_KEY, { mode: false });
  return !!stored?.mode;
}

function resolveInitialInputStyleId() {
  const stored = readJson(INPUT_STYLE_STORAGE_KEY, null);
  const id = stored?.id ?? DEFAULT_INPUT_STYLE_ID;
  return getInputStyle(id).id;
}

function applyCssVars(cssVars) {
  // Apply on body so values win over `body.dark-mode { --mp-* }` stylesheet rules.
  const target = document.body;
  Object.entries(cssVars).forEach(([key, value]) => {
    target.style.setProperty(key, value);
  });
}

export function ThemeProvider({ children }) {
  const [themeId, setThemeIdState] = useState(resolveInitialThemeId);
  const [isDarkMode, setIsDarkModeState] = useState(resolveInitialDarkMode);
  const [inputStyleId, setInputStyleIdState] = useState(
    resolveInitialInputStyleId
  );

  const preset = useMemo(() => getThemePreset(themeId), [themeId]);
  const inputStyle = useMemo(
    () => getInputStyle(inputStyleId),
    [inputStyleId]
  );
  const activeMode = useMemo(
    () => getActiveThemeMode(preset, isDarkMode),
    [preset, isDarkMode]
  );

  useLayoutEffect(() => {
    applyCssVars(activeMode.css);
    document.body.classList.toggle("dark-mode", isDarkMode);
    document.documentElement.dataset.panelTheme = preset.id;
    document.body.dataset.inputStyle = inputStyle.id;
  }, [activeMode, isDarkMode, preset.id, inputStyle.id]);

  const setThemeId = useCallback((id) => {
    const next = getThemePreset(id).id;
    setThemeIdState(next);
    writeJson(THEME_STORAGE_KEY, { id: next });
  }, []);

  const setDarkMode = useCallback((mode) => {
    const next = !!mode;
    setIsDarkModeState(next);
    writeJson(MODE_STORAGE_KEY, { mode: next });
  }, []);

  const toggleDarkMode = useCallback(() => {
    setIsDarkModeState((prev) => {
      const next = !prev;
      writeJson(MODE_STORAGE_KEY, { mode: next });
      return next;
    });
  }, []);

  const setInputStyleId = useCallback((id) => {
    const next = getInputStyle(id).id;
    setInputStyleIdState(next);
    writeJson(INPUT_STYLE_STORAGE_KEY, { id: next });
  }, []);

  const value = useMemo(
    () => ({
      themeId: preset.id,
      themes: presets,
      preset,
      isDarkMode,
      activeMode,
      antdToken: activeMode.antd,
      inputStyleId: inputStyle.id,
      inputStyles,
      inputStyle,
      setThemeId,
      setDarkMode,
      toggleDarkMode,
      setInputStyleId,
    }),
    [
      preset,
      isDarkMode,
      activeMode,
      inputStyle,
      setThemeId,
      setDarkMode,
      toggleDarkMode,
      setInputStyleId,
    ]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return ctx;
}
