"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const extractDir = process.argv[2];
const scriptDir = process.argv[3] || __dirname;

if (!extractDir) {
  console.error("Usage: node patch.js <extractedAsarDir> [scriptDir]");
  process.exit(1);
}

const srcRoot = path.join(__dirname, "src");
const studioOrder = [
  "icons.js",
  "presets.js",
  "fx-engine.js",
  "productivity.js",
  "ui.js",
  "main.js",
];

// Load DEFAULT_CONFIG directly from src/studio/presets.js as single source of truth
const presetsSrc = fs.readFileSync(path.join(srcRoot, "studio", "presets.js"), "utf8");
const sandbox = { globalThis: {} };
vm.runInNewContext(presetsSrc, sandbox);
const defaultConfig = sandbox.globalThis.__AGY_STUDIO_NS__?.DEFAULT_CONFIG;
if (!defaultConfig) {
  console.error("Failed to load DEFAULT_CONFIG from src/studio/presets.js");
  process.exit(1);
}

// 1. Copy src/scheme-handler.js -> dist/agyStudioScheme.js
const distDir = path.join(extractDir, "dist");
const schemeHandlerDest = path.join(distDir, "agyStudioScheme.js");
fs.copyFileSync(path.join(srcRoot, "scheme-handler.js"), schemeHandlerDest);
console.log("Copied agyStudioScheme.js");

// 2. Patch dist/customScheme.js
const customSchemePath = path.join(distDir, "customScheme.js");
let customScheme = fs.readFileSync(customSchemePath, "utf8");

if (!customScheme.includes("agy-bg")) {
  const schemeTarget = "scheme: 'plugin',";
  if (!customScheme.includes(schemeTarget)) {
    console.error("Could not find schemeTarget in customScheme.js");
    process.exit(1);
  }

  customScheme = customScheme.replace(
    schemeTarget,
    "scheme: 'agy-bg',\n            privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true },\n        },\n        {\n            scheme: 'plugin',"
  );

  const handlerTarget = "function registerCustomSchemeHandlers() {";
  if (!customScheme.includes(handlerTarget)) {
    console.error("Could not find handlerTarget in customScheme.js");
    process.exit(1);
  }

  const initCall =
    "function registerCustomSchemeHandlers() {\n" +
    "    require('./agyStudioScheme').registerAgyStudioSchemeHandlers(electron_1, " +
    JSON.stringify(scriptDir) +
    ", " +
    JSON.stringify(defaultConfig) +
    ");";

  customScheme = customScheme.replace(handlerTarget, initCall);
  fs.writeFileSync(customSchemePath, customScheme, "utf8");
  console.log("Patched customScheme.js");
}

// 3. Bundle src/studio/*.js into dist/preload.js
const preloadPath = path.join(distDir, "preload.js");
let preload = fs.readFileSync(preloadPath, "utf8");

if (!preload.includes("__AGY_STUDIO_V6__")) {
  const chunks = studioOrder.map((file) => {
    const filePath = path.join(srcRoot, "studio", file);
    return "// === " + file + " ===\n" + fs.readFileSync(filePath, "utf8");
  });
  preload = preload + "\n\n// === Antigravity Studio v6 ===\n" + chunks.join("\n\n");
  fs.writeFileSync(preloadPath, preload, "utf8");
  console.log("Patched preload.js");
}
