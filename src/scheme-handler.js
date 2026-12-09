"use strict";

const fs = require("fs");
const path = require("path");
const os = require("os");
const url = require("url");

const VIDEO_EXTS = new Set([".mp4", ".webm", ".mov", ".m4v"]);
const IMAGE_EXTS = new Set([".gif", ".png", ".jpg", ".jpeg", ".webp"]);

const DEFAULT_SNIPPETS = [
  {
    id: "code-review",
    title: "Code Review",
    text: "Review the code below for bugs, edge cases, performance issues, and readability improvements. List only concrete, high-impact findings with exact fixes."
  },
  {
    id: "concise-answer",
    title: "Concise Answer",
    text: "Answer concisely using bullet points. Skip introductory filler and show only the essential steps or code."
  },
  {
    id: "debug-root-cause",
    title: "Debug & Root Cause",
    text: "Analyze this error and identify the root cause before proposing a fix. Explain why it happens and verify edge cases."
  },
  {
    id: "unit-tests",
    title: "Unit Tests",
    text: "Write comprehensive unit tests covering happy paths, boundary conditions, and error handling. Match the repository's existing test framework."
  },
  {
    id: "refactor-cleanly",
    title: "Refactor Cleanly",
    text: "Refactor this code to eliminate duplication, simplify control flow with early returns, and preserve existing behavior and public interfaces."
  }
];

function getKind(ext) {
  return IMAGE_EXTS.has(ext) ? "image" : "video";
}

function registerAgyStudioSchemeHandlers(electronModule, scriptDir, defaultConfig) {
  const studioDir = path.join(os.homedir(), ".antigravity-studio");
  const legacyConfigPath = path.join(os.homedir(), ".antigravity-bg-config.json");
  const configPath = path.join(studioDir, "config.json");
  const notesPath = path.join(studioDir, "notes.md");
  const snippetsPath = path.join(studioDir, "snippets.json");

  const ensureStudioDir = () => {
    if (!fs.existsSync(studioDir)) {
      fs.mkdirSync(studioDir, { recursive: true });
    }
    if (!fs.existsSync(configPath) && fs.existsSync(legacyConfigPath)) {
      try {
        fs.copyFileSync(legacyConfigPath, configPath);
      } catch {}
    }
  };

  const readJson = (filePath, fallback) => {
    try {
      if (fs.existsSync(filePath)) {
        return JSON.parse(fs.readFileSync(filePath, "utf8"));
      }
    } catch {}
    return fallback;
  };

  const readConfig = () => {
    ensureStudioDir();
    const parsed = readJson(configPath, {});
    return {
      ...defaultConfig,
      ...parsed,
      customPresets: parsed.customPresets || {},
      customFolders: Array.isArray(parsed.customFolders) ? parsed.customFolders : [],
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
    };
  };

  const writeConfig = (cfg) => {
    ensureStudioDir();
    try {
      fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2), "utf8");
    } catch {}
  };

  const readSnippets = () => {
    ensureStudioDir();
    if (!fs.existsSync(snippetsPath)) {
      try {
        fs.writeFileSync(snippetsPath, JSON.stringify(DEFAULT_SNIPPETS, null, 2), "utf8");
      } catch {}
      return DEFAULT_SNIPPETS.slice();
    }
    const list = readJson(snippetsPath, DEFAULT_SNIPPETS);
    return Array.isArray(list) ? list : DEFAULT_SNIPPETS.slice();
  };

  const writeSnippets = (list) => {
    ensureStudioDir();
    try {
      fs.writeFileSync(snippetsPath, JSON.stringify(list, null, 2), "utf8");
    } catch {}
  };

  const readNotes = () => {
    ensureStudioDir();
    try {
      if (fs.existsSync(notesPath)) {
        return fs.readFileSync(notesPath, "utf8");
      }
    } catch {}
    return "";
  };

  const writeNotes = (content) => {
    ensureStudioDir();
    try {
      fs.writeFileSync(notesPath, String(content || ""), "utf8");
    } catch {}
  };

  const scanMedia = () => {
    const cfg = readConfig();
    const baseDirs = [
      path.join(os.homedir(), "Desktop"),
      path.join(os.homedir(), "AntigravityBG"),
      path.join(os.homedir(), "AntigravityBG", "videos"),
    ];
    if (scriptDir) {
      baseDirs.push(scriptDir, path.join(scriptDir, "videos"));
    }
    for (const custom of cfg.customFolders || []) {
      if (typeof custom === "string" && custom.trim()) {
        baseDirs.push(custom.trim());
      }
    }

    const seen = new Set();
    const list = [];
    for (const dir of baseDirs) {
      try {
        if (!fs.existsSync(dir)) continue;
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          if (!entry.isFile()) continue;
          const ext = path.extname(entry.name).toLowerCase();
          if (!VIDEO_EXTS.has(ext) && !IMAGE_EXTS.has(ext)) continue;
          const full = path.join(dir, entry.name);
          const key = full.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            list.push({ name: entry.name, path: full, dir, kind: getKind(ext) });
          }
        }
      } catch {}
    }

    if (cfg.activeVideo && fs.existsSync(cfg.activeVideo) && !seen.has(cfg.activeVideo.toLowerCase())) {
      const ext = path.extname(cfg.activeVideo).toLowerCase();
      list.unshift({
        name: path.basename(cfg.activeVideo),
        path: cfg.activeVideo,
        dir: path.dirname(cfg.activeVideo),
        kind: getKind(ext),
      });
    }

    const favSet = new Set((cfg.favorites || []).map((f) => String(f).toLowerCase()));
    list.sort((a, b) => {
      const af = favSet.has(a.path.toLowerCase()) ? 0 : 1;
      const bf = favSet.has(b.path.toLowerCase()) ? 0 : 1;
      if (af !== bf) return af - bf;
      return a.name.localeCompare(b.name);
    });
    return list;
  };

  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  const jsonRes = (payload, status = 200) =>
    new Response(JSON.stringify(payload), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  electronModule.protocol.handle("agy-bg", async (request) => {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const reqUrl = new URL(request.url);
    if (reqUrl.hostname === "api") {
      if (reqUrl.pathname === "/list") {
        return jsonRes({ videos: scanMedia(), config: readConfig() });
      }

      if (reqUrl.pathname === "/config" && request.method === "POST") {
        try {
          const body = await request.json();
          const cur = readConfig();
          const next = { ...cur, ...body };
          writeConfig(next);
          return jsonRes({ ok: true, config: next });
        } catch (err) {
          return jsonRes({ ok: false, error: String(err) }, 400);
        }
      }

      if (reqUrl.pathname === "/pick") {
        try {
          const win = electronModule.BrowserWindow.getFocusedWindow() || electronModule.BrowserWindow.getAllWindows()[0];
          const res = await electronModule.dialog.showOpenDialog(win, {
            title: "Select Background Video or Image",
            properties: ["openFile"],
            filters: [
              { name: "Media (Video & Images)", extensions: ["mp4", "webm", "mov", "m4v", "gif", "png", "jpg", "jpeg", "webp"] },
            ],
          });
          if (!res.canceled && res.filePaths && res.filePaths[0]) {
            const chosen = res.filePaths[0];
            const next = { ...readConfig(), activeVideo: chosen, enabled: true };
            writeConfig(next);
            return jsonRes({ ok: true, path: chosen, name: path.basename(chosen), config: next });
          }
          return jsonRes({ ok: false, canceled: true });
        } catch (err) {
          return jsonRes({ ok: false, error: String(err) }, 500);
        }
      }

      if (reqUrl.pathname === "/pick-folder") {
        try {
          const win = electronModule.BrowserWindow.getFocusedWindow() || electronModule.BrowserWindow.getAllWindows()[0];
          const res = await electronModule.dialog.showOpenDialog(win, {
            title: "Add Media Folder",
            properties: ["openDirectory"],
          });
          if (!res.canceled && res.filePaths && res.filePaths[0]) {
            const folder = res.filePaths[0];
            const cur = readConfig();
            const existing = cur.customFolders || [];
            const has = existing.some((f) => f.toLowerCase() === folder.toLowerCase());
            const nextFolders = has ? existing : [...existing, folder];
            const next = { ...cur, customFolders: nextFolders };
            writeConfig(next);
            return jsonRes({ ok: true, folder, videos: scanMedia(), config: next });
          }
          return jsonRes({ ok: false, canceled: true });
        } catch (err) {
          return jsonRes({ ok: false, error: String(err) }, 500);
        }
      }

      if (reqUrl.pathname === "/notes") {
        if (request.method === "POST") {
          try {
            const body = await request.json();
            writeNotes(body.content || "");
            return jsonRes({ ok: true });
          } catch (err) {
            return jsonRes({ ok: false, error: String(err) }, 400);
          }
        }
        return jsonRes({ ok: true, content: readNotes() });
      }

      if (reqUrl.pathname === "/snippets") {
        if (request.method === "POST") {
          try {
            const body = await request.json();
            const list = Array.isArray(body.snippets) ? body.snippets : [];
            writeSnippets(list);
            return jsonRes({ ok: true, snippets: list });
          } catch (err) {
            return jsonRes({ ok: false, error: String(err) }, 400);
          }
        }
        return jsonRes({ ok: true, snippets: readSnippets() });
      }

      if (reqUrl.pathname === "/export-chat" && request.method === "POST") {
        try {
          const body = await request.json();
          const win = electronModule.BrowserWindow.getFocusedWindow() || electronModule.BrowserWindow.getAllWindows()[0];
          const res = await electronModule.dialog.showSaveDialog(win, {
            title: "Export Conversation to Markdown",
            defaultPath: path.join(os.homedir(), "Desktop", "antigravity-chat.md"),
            filters: [{ name: "Markdown", extensions: ["md"] }],
          });
          if (!res.canceled && res.filePath) {
            fs.writeFileSync(res.filePath, String(body.markdown || ""), "utf8");
            return jsonRes({ ok: true, path: res.filePath });
          }
          return jsonRes({ ok: false, canceled: true });
        } catch (err) {
          return jsonRes({ ok: false, error: String(err) }, 500);
        }
      }
    }

    const cfg = readConfig();
    const fileParam = reqUrl.searchParams.get("file");
    let target = fileParam && fs.existsSync(fileParam) ? fileParam : "";
    if (!target && cfg.activeVideo && fs.existsSync(cfg.activeVideo)) {
      target = cfg.activeVideo;
    }
    if (!target) {
      const media = scanMedia();
      const filmDefault = media.find((v) => v.name.toLowerCase() === "film.mp4");
      target = (filmDefault || media[0])?.path || "";
    }
    if (!target || !fs.existsSync(target)) {
      return new Response("No media found", { status: 404, headers: corsHeaders });
    }
    return electronModule.net.fetch(url.pathToFileURL(target).toString());
  });
}

module.exports = { registerAgyStudioSchemeHandlers };
