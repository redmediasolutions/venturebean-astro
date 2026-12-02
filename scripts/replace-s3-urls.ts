import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_PATH = fileURLToPath(import.meta.url);

const OLD_BASE_URLS = [
  "https://redmediaassets.s3.ap-south-1.amazonaws.com",
  "https://redmediaassets.s3.amazonaws.com",
];
const NEW_BASE_URL = "https://assets.redmediasolutions.in";
const DRY_RUN = process.argv.includes("--dry-run");

const IGNORE_DIRS = new Set([
  "node_modules",
  ".git",
  ".astro",
  "dist",
  ".vercel",
  ".netlify",
  ".output",
]);

const TEXT_EXTENSIONS = new Set([
  ".astro",
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
  ".md",
  ".mdx",
  ".html",
  ".css",
  ".scss",
  ".yaml",
  ".yml",
  ".env",
  ".txt",
]);

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, files);
    } else if (
      entry.isFile() &&
      (TEXT_EXTENSIONS.has(path.extname(entry.name).toLowerCase()) || entry.name.startsWith(".env"))
    ) {
      files.push(fullPath);
    }
  }
  return files;
}

function main() {
  const root = process.cwd();
  const files = walk(root);
  let changedFiles = 0;
  let totalReplacements = 0;

  console.log(`Scanning ${files.length} files in ${root} (${DRY_RUN ? "DRY RUN" : "LIVE WRITE"})...`);

  for (const file of files) {
    // Don't rewrite this migration script itself
    if (file === SCRIPT_PATH) continue;


    const original = fs.readFileSync(file, "utf8");
    let updated = original;
    let fileReplacements = 0;

    for (const oldBase of OLD_BASE_URLS) {
      const parts = updated.split(oldBase);
      if (parts.length > 1) {
        fileReplacements += parts.length - 1;
        updated = parts.join(NEW_BASE_URL);
      }
    }

    if (fileReplacements > 0) {
      changedFiles++;
      totalReplacements += fileReplacements;
      const rel = path.relative(root, file);
      console.log(`${DRY_RUN ? "[DRY RUN]" : "[UPDATED]"} ${rel} (${fileReplacements} replacement${fileReplacements === 1 ? "" : "s"})`);

      if (!DRY_RUN) {
        fs.writeFileSync(file, updated, "utf8");
      }
    }
  }

  console.log(
    `\nDone: ${totalReplacements} URL${totalReplacements === 1 ? "" : "s"} across ${changedFiles} file${changedFiles === 1 ? "" : "s"} ${DRY_RUN ? "would be" : ""} updated.`
  );
}

main();
