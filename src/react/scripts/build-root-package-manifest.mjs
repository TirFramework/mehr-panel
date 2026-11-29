import { readFileSync } from "fs";
import { dirname, join, resolve } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const laravelDev = JSON.parse(
  readFileSync(join(__dirname, "laravel-root-dev-deps.json"), "utf8")
);

/**
 * @param {Record<string, unknown>} reactManifest
 * @returns {Record<string, unknown>}
 */
export function buildRootPackageManifest(reactManifest) {
  const manifest = structuredClone(reactManifest);

  manifest.devDependencies = {
    ...(manifest.devDependencies ?? {}),
    ...laravelDev,
  };

  for (const section of ["dependencies", "devDependencies"]) {
    if (manifest[section]) {
      manifest[section] = Object.fromEntries(
        Object.entries(manifest[section]).sort(([a], [b]) =>
          a.localeCompare(b)
        )
      );
    }
  }

  return manifest;
}