import { existsSync, readFileSync, writeFileSync } from "fs";
import { dirname, join, resolve } from "path";
import { fileURLToPath } from "url";
import { buildRootPackageManifest } from "./build-root-package-manifest.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const reactDir = resolve(__dirname, "..");

/** Package repo layout: `src/react` next to `src/vite.config.js` — not published `resources/admin`. */
if (!existsSync(join(reactDir, "..", "vite.config.js"))) {
  process.exit(0);
}

const react = JSON.parse(readFileSync(join(reactDir, "package.json"), "utf8"));
const manifest = buildRootPackageManifest(react);
const targetPath = join(reactDir, "..", "package.json");

writeFileSync(targetPath, `${JSON.stringify(manifest, null, 4)}\n`, "utf8");