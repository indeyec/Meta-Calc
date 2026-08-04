import rawStyles from "./styles.css?raw";

function loadStylesFromDisk(): string {
  /* eslint-disable @typescript-eslint/no-require-imports -- Vitest-only fallback when ?raw is empty */
  const { readFileSync } = require("node:fs") as typeof import("node:fs");
  const { dirname, join } = require("node:path") as typeof import("node:path");
  const { fileURLToPath } = require("node:url") as typeof import("node:url");
  /* eslint-enable @typescript-eslint/no-require-imports */

  const stylesPath = join(
    dirname(fileURLToPath(import.meta.url)),
    "styles.css",
  );

  return readFileSync(stylesPath, "utf8");
}

export const APP_STYLES = import.meta.env.VITEST
  ? loadStylesFromDisk()
  : rawStyles;

const STYLE_ELEMENT_ID = "app-styles";

export function injectAppStyles(target: ParentNode = document.head): void {
  if (target.querySelector(`[data-testid="${STYLE_ELEMENT_ID}"]`)) {
    return;
  }

  const style = document.createElement("style");
  style.setAttribute("data-testid", STYLE_ELEMENT_ID);
  style.textContent = APP_STYLES;
  target.appendChild(style);
}
