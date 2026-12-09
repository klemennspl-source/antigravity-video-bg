const fs = require('fs');
const path = require('path');

// === Customization Options ===
const VIDEO_OPACITY = 0.22;       // 0.10 - 0.50 recommended
const VIDEO_BLEND_MODE = 'screen'; // 'screen', 'lighten', or 'normal'

const extractDir = process.argv[2];
const scriptDir = process.argv[3] || __dirname;

if (!extractDir) {
  console.error('Usage: node patch.js <extractedAsarDir> [scriptDir]');
  process.exit(1);
}

// 1. Patch dist/customScheme.js to register agy-bg:// protocol
const customSchemePath = path.join(extractDir, 'dist', 'customScheme.js');
let customScheme = fs.readFileSync(customSchemePath, 'utf8');

if (!customScheme.includes('agy-bg')) {
  const schemeTarget = `scheme: 'plugin',`;
  if (!customScheme.includes(schemeTarget)) {
    console.error('Could not find schemeTarget in customScheme.js');
    process.exit(1);
  }

  customScheme = customScheme.replace(
    schemeTarget,
    `scheme: 'agy-bg',\n            privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },\n        },\n        {\n            scheme: 'plugin',`
  );

  const handlerTarget = `function registerCustomSchemeHandlers() {`;
  if (!customScheme.includes(handlerTarget)) {
    console.error('Could not find handlerTarget in customScheme.js');
    process.exit(1);
  }

  const escapedScriptDir = JSON.stringify(scriptDir);
  const handlerInject = `function registerCustomSchemeHandlers() {
    electron_1.protocol.handle('agy-bg', () => {
        const fsLocal = require('fs');
        const pathLocal = require('path');
        const osLocal = require('os');
        const urlLocal = require('url');
        const candidates = [
            pathLocal.join(osLocal.homedir(), 'Desktop', 'film.mp4'),
            pathLocal.join(osLocal.homedir(), 'AntigravityBG', 'film.mp4'),
            pathLocal.join(${escapedScriptDir}, 'film.mp4'),
        ];
        const found = candidates.find((p) => fsLocal.existsSync(p));
        if (!found) {
            return new Response('film.mp4 not found', { status: 404 });
        }
        return electron_1.net.fetch(urlLocal.pathToFileURL(found).toString());
    });`;

  customScheme = customScheme.replace(handlerTarget, handlerInject);
  fs.writeFileSync(customSchemePath, customScheme, 'utf8');
  console.log('Patched customScheme.js');
}

// 2. Patch dist/preload.js to inject the looping background video
const preloadPath = path.join(extractDir, 'dist', 'preload.js');
let preload = fs.readFileSync(preloadPath, 'utf8');

if (!preload.includes('installAgyVideoBackground')) {
  const videoInjection = `
function installAgyVideoBackground() {
    const g = globalThis;
    const h = g.location?.hostname;
    const okHost = !g.location ||
        (/^https?:$/.test(g.location.protocol ?? '') &&
            (h === '127.0.0.1' || h === 'localhost'));
    if (!okHost || (g.top && g.self && g.top !== g.self)) {
        return;
    }
    const ensureVideo = () => {
        const doc = g.document;
        if (!doc || !doc.body) return;
        if (!doc.getElementById('agy-bg-style')) {
            const style = doc.createElement('style');
            style.id = 'agy-bg-style';
            style.textContent = \`
                #agy-bg-video {
                    position: fixed;
                    inset: 0;
                    width: 100vw;
                    height: 100vh;
                    object-fit: cover;
                    z-index: 2147483647;
                    pointer-events: none;
                    opacity: ${VIDEO_OPACITY};
                    mix-blend-mode: ${VIDEO_BLEND_MODE};
                }
            \`;
            (doc.head || doc.documentElement).appendChild(style);
        }
        if (!doc.getElementById('agy-bg-video')) {
            const video = doc.createElement('video');
            video.id = 'agy-bg-video';
            video.src = 'agy-bg://local/film.mp4';
            video.autoplay = true;
            video.loop = true;
            video.muted = true;
            video.playsInline = true;
            doc.body.appendChild(video);
            video.play?.().catch(() => {});
        }
    };
    if (g.document?.readyState === 'loading') {
        g.document.addEventListener('DOMContentLoaded', ensureVideo);
    } else {
        ensureVideo();
    }
    g.addEventListener?.('load', ensureVideo);
}
installAgyVideoBackground();
`;
  preload = preload + '\n' + videoInjection;
  fs.writeFileSync(preloadPath, preload, 'utf8');
  console.log('Patched preload.js');
}
