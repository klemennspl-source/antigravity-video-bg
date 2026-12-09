# Google Antigravity Studio (v6)

A modular UI customization, media background, particle effects, and productivity suite for the **Google Antigravity** desktop app (Antigravity 2.0) on **Windows** and **macOS (experimental)** — built with clean vector SVG icons, persistent local configuration, and a safe backup/restore pipeline.

## Highlights

- **Pure SVG Interface:** Draggable glassmorphic control panel (`Studio` dock or `Ctrl + Shift + B`) with zero emojis and an optional compact Quick Action Bar.
- **Media Library & Custom Folders:** Browse all videos (`.mp4`, `.webm`, `.mov`, `.m4v`) and images/GIFs (`.gif`, `.png`, `.jpg`, `.jpeg`, `.webp`) in a dedicated thumbnail grid modal. Add any number of custom folders (`+ Add Folder`), pin favorites, filter/search, or **Drag & Drop** files directly onto the Studio window.
- **Framing & Crop Controls:** Fine-tune `Object Fit` (`cover`, `contain`, `fill`), `Position X/Y` (`0% - 100%`), `Zoom` (`100% - 200%`), `Rotate` (`0 / 90 / 180 / 270 deg`), `Flip X/Y`, plus 5 one-click framing presets.
- **Video Look Presets & Filters:** 8 standalone media look presets (*Original*, *Subtle Dark*, *Cinematic Moody*, *Vibrant Glow*, *Noir B&W*, *Warm Vintage*, *Frosted Soft*, *Cyber Tint*) plus live sliders for Opacity, Brightness, Contrast, Blur, Saturation, Grayscale, Sepia, Hue Rotate, Speed, Volume, and Blend Mode.
- **11 Canvas Particle Effects (30/60 FPS):** *Snow*, *Rain*, *Matrix Rain*, *Sakura Petals*, *Inferno Embers*, *Fireflies*, *Bubbles*, *Stars*, *Constellation*, *Neon Grid*, and *Confetti* — with optional cursor reaction (*Repel* / *Attract*), FPS cap/counter, Vignette, Screen Tint, and CRT Scanlines.
- **Typography, Section Colors & Custom CSS:** Customize font family, scale, letter spacing, window border glow (*Static*, *Breathing*, *RGB Rainbow*), independent text colors for Headings, Body/Chat, Sidebar, Code Blocks, and Links (with quick swatches), and raw Custom CSS.
- **12 Built-in Presets + Custom Presets + JSON Export/Import:** Switch full themes in one click, save your own presets, and copy/import JSON configs.
- **Productivity & QoL Tools (`Tools` Tab):**
  - **Prompt Snippets:** One-click English prompt templates inserted straight into the active chat box (or copied to clipboard), with search and custom snippet creation.
  - **Scratchpad Notes:** Persistent auto-saved Markdown notes (`%USERPROFILE%\.antigravity-studio\notes.md`).
  - **Privacy / Stream Blur:** Instant blur over chat content and sidebar names (clears on hover).
  - **Zen / Focus Mode:** Hide sidebars to focus strictly on the conversation.
  - **Code & Chat Helpers:** Collapse long `<pre>` blocks, force code word wrap, floating Top/Bottom scroll buttons, and one-click **Export Conversation to Markdown**.
  - **Clock, Pomodoro & Completion Chime:** Optional 25-minute Pomodoro timer widget and subtle Web Audio chime when long agent responses finish.
- **Auto-Update Safety (SHA-256 Guard):** `inject.ps1` tracks the hash of the patched `app.asar` and automatically refreshes `app.asar.bak` if Google Antigravity updates itself.

---

## Project Architecture

```text
antigravity-video-bg/
├── src/
│   ├── scheme-handler.js      # Main-process agy-bg:// protocol & persistent storage API
│   └── studio/
│       ├── icons.js           # Inline Lucide-style SVG icon library
│       ├── presets.js         # Default config, framing presets, video looks & 12 full themes
│       ├── fx-engine.js       # 60/30 FPS canvas particle & grid renderer
│       ├── productivity.js    # Snippets, notes, privacy blur, zen mode, code & chat tools
│       ├── ui.js              # Draggable Studio panel, Media Library modal & Quick Bar
│       └── main.js            # Orchestrator, shortcuts, drag-and-drop & auto-pause
├── patch.js                   # Modular builder & ASAR patch injector
├── inject.ps1                 # Windows injector with SHA-256 update guard
├── restore.ps1                # Windows one-click restore from app.asar.bak
├── inject.sh                  # macOS injector (SHA-256 guard + ad-hoc codesign)
├── restore.sh                 # macOS restore from app.asar.bak
├── install-shortcuts.ps1      # Creates Windows Desktop shortcuts for Inject & Restore
└── .gitattributes             # Enforces LF for .sh and CRLF for .ps1
```

---

## Requirements

- **Windows** (`%LOCALAPPDATA%\Programs\antigravity`) or **macOS** (`/Applications/Antigravity.app`) with **Google Antigravity** installed
- **Node.js** (v18+ recommended, with `npx` available for `@electron/asar`)

---

## Quick Start (Windows)

1. Clone the repository:
   ```bash
   git clone https://github.com/ki3pek/antigravity-video-bg.git
   cd antigravity-video-bg
   ```
2. *(Optional)* Drop a video/image (for example `film.mp4`) onto your Desktop, into `%USERPROFILE%\AntigravityBG\`, or into `antigravity-video-bg\videos\`. You can also add custom folders later inside the **Media Library**.
3. Run the injector (closes Antigravity, creates `app.asar.bak`, injects Studio v6, and restarts Antigravity):
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\inject.ps1
   ```
4. *(Optional)* Create Desktop shortcuts for one-click patching and restoring:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\install-shortcuts.ps1
   ```
5. Click the **`Studio`** pill in the bottom-right corner of Google Antigravity (or press **`Ctrl + Shift + B`**).

---

## Quick Start (macOS — Experimental)

1. Clone the repository and make the shell scripts executable:
   ```bash
   git clone https://github.com/ki3pek/antigravity-video-bg.git
   cd antigravity-video-bg
   chmod +x inject.sh restore.sh
   ```
2. Run the injector (pass a custom `.app` path as argument 1 if Antigravity is not in `/Applications/Antigravity.app`):
   ```bash
   ./inject.sh
   ```
   > **Note (macOS Gatekeeper / Apple Silicon):** Modifying `app.asar` invalidates the original app signature, so `inject.sh` automatically runs `codesign --force --deep --sign -` to apply a local ad-hoc signature. If Antigravity resides in `/Applications` owned by root, run `sudo ./inject.sh` or re-sign manually. Also verify that your macOS build does not enforce `EnableEmbeddedAsarIntegrityValidation`.
3. Click **`Studio`** in the bottom-right corner (or press **`Cmd + Shift + B`**).

---

## Keyboard Shortcuts

| Shortcut (Windows / macOS) | Action |
| :--- | :--- |
| `Ctrl / Cmd + Shift + B` | Open / close Studio window |
| `Ctrl / Cmd + Shift + V` | Toggle background media ON / OFF |
| `Ctrl / Cmd + Shift + E` | Toggle canvas effects ON / OFF |
| `Ctrl / Cmd + Shift + X` | Toggle Privacy / Stream Blur |
| `Ctrl / Cmd + Shift + Z` | Toggle Zen / Focus Mode |
| `Ctrl / Cmd + Shift + P` | Jump straight to Prompt Snippets (`Tools` tab) |

---

## Data Storage & Restoring

All your settings, custom folders, favorites, snippets, and notes are stored locally in `~/.antigravity-studio/`:
- `config.json`
- `snippets.json`
- `notes.md`

To revert Google Antigravity to its untouched original state at any time:
- **Windows:** `powershell -ExecutionPolicy Bypass -File .\restore.ps1` (or double-click **Restore Antigravity Original** on your Desktop)
- **macOS:** `./restore.sh`

---

## Troubleshooting

- **Antigravity updated and the background disappeared:** Simply run `inject.ps1` (or click **Inject Antigravity Video BG** on your Desktop). The SHA-256 update guard detects the new `app.asar`, refreshes `app.asar.bak` automatically, and re-applies Studio v6.
- **Video plays silently:** Volume defaults to `0%` (muted) so browser autoplay works reliably. Raise the **Volume** slider in the **Media** tab if your video has audio.
- **Disclaimer:** Unofficial UI modification for personal customization. Use at your own risk.
