/**
 * Input appearance presets — applied via body[data-input-style="…"] CSS only.
 */
export const DEFAULT_INPUT_STYLE_ID = "default";
export const INPUT_STYLE_STORAGE_KEY = "panelInputStyle";

const inputStyles = [
  {
    id: "default",
    nameKey: "INPUT_STYLE_DEFAULT",
    descKey: "INPUT_STYLE_DEFAULT_DESC",
  },
  {
    id: "outlined",
    nameKey: "INPUT_STYLE_OUTLINED",
    descKey: "INPUT_STYLE_OUTLINED_DESC",
  },
  {
    id: "filled",
    nameKey: "INPUT_STYLE_FILLED",
    descKey: "INPUT_STYLE_FILLED_DESC",
  },
  {
    id: "underlined",
    nameKey: "INPUT_STYLE_UNDERLINED",
    descKey: "INPUT_STYLE_UNDERLINED_DESC",
  },
  {
    id: "material",
    nameKey: "INPUT_STYLE_MATERIAL",
    descKey: "INPUT_STYLE_MATERIAL_DESC",
  },
  {
    id: "soft",
    nameKey: "INPUT_STYLE_SOFT",
    descKey: "INPUT_STYLE_SOFT_DESC",
  },
];

export function getInputStyle(id) {
  return inputStyles.find((s) => s.id === id) || inputStyles[0];
}

export default inputStyles;
