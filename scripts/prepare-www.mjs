import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const webDir = resolve(root, "www");

const runtimeFiles = [
  "index.html",
  "drive-photos.html",
  "mb-gmail.html",
  "tasker-a9.js",
  "a9-errors.js",
  "a9-log.js",
  "a9-phone.js",
  "manifest.webmanifest",
  "favicon.svg",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "apple-touch-icon.png",
];

rmSync(webDir, { recursive: true, force: true });
mkdirSync(webDir, { recursive: true });

for (const file of runtimeFiles) {
  const src = resolve(root, file);
  if (!existsSync(src)) {
    throw new Error(`Missing required runtime file: ${file}`);
  }
  cpSync(src, resolve(webDir, file));
}

for (const htmlFile of ["index.html", "drive-photos.html"]) {
  const target = resolve(webDir, htmlFile);
  const content = readFileSync(target, "utf8");
  let updated = content.replace(/,?\s*viewport-fit=cover/gi, "");
  if (htmlFile === "index.html") {
    updated = updated.replace(/<script id="ne-demo-seed">[\s\S]*?<\/script>/gi, "");
  }
  if (updated !== content) {
    writeFileSync(target, updated, "utf8");
  }
}

console.log(`Prepared ${runtimeFiles.length} runtime files in ${webDir}`);
