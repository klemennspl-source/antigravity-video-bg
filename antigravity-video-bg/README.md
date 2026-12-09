# Google Antigravity Video Background

Add a custom looping `.mp4` video background to the **Google Antigravity** desktop app (Antigravity 2.0) on Windows.

## How It Works

Google Antigravity is an Electron desktop application packaged in `app.asar`. This tool:
1. Creates a clean backup of your original `app.asar` (`app.asar.bak`).
2. Registers a custom `agy-bg://` Electron protocol in `dist/customScheme.js` to stream your local `film.mp4` file without Chromium `file://` restrictions.
3. Injects a non-interactive (`pointer-events: none`) looping `<video>` overlay in `dist/preload.js` using `mix-blend-mode: screen` and subtle opacity so the UI remains crisp and readable.
4. Includes a one-click restore script to revert back to the original `app.asar` at any time.

## Requirements

- **Windows** with **Google Antigravity** installed in `%LOCALAPPDATA%\Programs\antigravity`
- **Node.js** (with `npx` available for `@electron/asar`)
- A video file named **`film.mp4`**

## Quick Start

1. Clone this repository:
   ```bash
   git clone https://github.com/ki3pek/antigravity-video-bg.git
   cd antigravity-video-bg
   ```
2. Put your video file as **`film.mp4`** in one of these locations:
   - Your **Desktop** (`%USERPROFILE%\Desktop\film.mp4`)
   - `%USERPROFILE%\AntigravityBG\film.mp4`
   - Directly inside this repository folder (`antigravity-video-bg\film.mp4`)
3. Run the injector:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\inject.ps1
   ```
4. *(Optional)* Create Desktop shortcuts for one-click patching and restoring:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\install-shortcuts.ps1
   ```

## Customization

Edit the top of `patch.js` before running `inject.ps1`:

```js
const VIDEO_OPACITY = 0.22;        // 0.10 - 0.50 recommended
const VIDEO_BLEND_MODE = 'screen'; // 'screen', 'lighten', or 'normal'
```

To swap the video later, simply replace `film.mp4` and restart Google Antigravity — no re-patching required.

## Restoring Original Google Antigravity

If an issue occurs or you want to remove the video background, run:
```powershell
powershell -ExecutionPolicy Bypass -File .\restore.ps1
```
(or double-click the **Restore Antigravity Original** shortcut if you ran `install-shortcuts.ps1`).

## Notes

- **App Updates:** When Google Antigravity auto-updates, `app.asar` will be overwritten. Just run `inject.ps1` again to re-apply the patch.
- **Disclaimer:** This is an unofficial UI modification for personal customization. Use at your own risk.
