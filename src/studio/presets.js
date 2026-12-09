(function () {
  const STUDIO = (globalThis.__AGY_STUDIO_NS__ = globalThis.__AGY_STUDIO_NS__ || {});

  STUDIO.DEFAULT_CONFIG = {
    // Media & Playlist
    enabled: true,
    activeVideo: "",
    volume: 0,
    shuffle: false,
    autoRotateMin: 0,
    customFolders: [],
    favorites: [],
    // Framing & Crop
    objectFit: "cover",
    posX: 50,
    posY: 50,
    zoom: 100,
    rotate: 0,
    flipX: false,
    flipY: false,
    // Filters
    opacity: 0.24,
    blendMode: "screen",
    brightness: 1.0,
    contrast: 1.0,
    blur: 0,
    saturate: 1.0,
    grayscale: 0,
    sepia: 0,
    hueRotate: 0,
    speed: 1.0,
    // Effects
    fxEnabled: true,
    effect: "none",
    mouseReact: "off",
    fpsLimit: 60,
    showFps: false,
    effectOpacity: 0.75,
    effectDensity: 75,
    effectSpeed: 1.0,
    effectSize: 1.0,
    effectColor: "#ffffff",
    vignette: 0,
    tintColor: "#000000",
    tintOpacity: 0,
    crtScanlines: false,
    // Theme & Fonts & Colors
    fontFamily: "default",
    fontScale: 100,
    letterSpacing: 0,
    accentColor: "#60a5fa",
    borderGlow: 0,
    glowMode: "static",
    headingColor: "",
    bodyTextColor: "",
    sidebarTextColor: "",
    codeTextColor: "",
    linkColor: "",
    customCss: "",
    // Tools & QoL
    privacyBlur: false,
    zenMode: false,
    codeCollapse: false,
    codeWordWrap: false,
    smartScroll: true,
    showClockWidget: false,
    completionChime: false,
    showQuickBar: true,
    // Studio UX
    hideFab: false,
    autoPause: true,
    panelPos: null,
    customPresets: {},
  };

  STUDIO.SWATCHES = ["#ffffff", "#38bdf8", "#22c55e", "#f472b6", "#f59e0b"];

  STUDIO.FRAMING_PRESETS = {
    "Center Cover": { objectFit: "cover", posX: 50, posY: 50, zoom: 100, rotate: 0, flipX: false, flipY: false },
    "Top Focus": { objectFit: "cover", posX: 50, posY: 15, zoom: 105 },
    "Bottom Focus": { objectFit: "cover", posX: 50, posY: 85, zoom: 105 },
    "Cinema Zoom": { objectFit: "cover", posX: 50, posY: 50, zoom: 125 },
    "Fit Full": { objectFit: "contain", posX: 50, posY: 50, zoom: 100 },
  };

  STUDIO.VIDEO_LOOKS = {
    Original: { opacity: 0.24, blendMode: "screen", brightness: 1.0, contrast: 1.0, blur: 0, saturate: 1.0, grayscale: 0, sepia: 0, hueRotate: 0 },
    "Subtle Dark": { opacity: 0.18, blendMode: "screen", brightness: 0.7, contrast: 1.1, blur: 1, saturate: 0.9, grayscale: 0, sepia: 0, hueRotate: 0 },
    "Cinematic Moody": { opacity: 0.28, blendMode: "screen", brightness: 0.85, contrast: 1.25, blur: 0, saturate: 0.85, grayscale: 15, sepia: 0, hueRotate: 0 },
    "Vibrant Glow": { opacity: 0.32, blendMode: "lighten", brightness: 1.1, contrast: 1.15, blur: 0, saturate: 1.5, grayscale: 0, sepia: 0, hueRotate: 0 },
    "Noir B&W": { opacity: 0.25, blendMode: "screen", brightness: 0.95, contrast: 1.3, blur: 0, saturate: 0, grayscale: 100, sepia: 0, hueRotate: 0 },
    "Warm Vintage": { opacity: 0.26, blendMode: "screen", brightness: 1.0, contrast: 1.05, blur: 0, saturate: 1.1, grayscale: 0, sepia: 55, hueRotate: 0 },
    "Frosted Soft": { opacity: 0.26, blendMode: "screen", brightness: 0.95, contrast: 0.95, blur: 8, saturate: 1.1, grayscale: 0, sepia: 0, hueRotate: 0 },
    "Cyber Tint": { opacity: 0.28, blendMode: "screen", brightness: 1.05, contrast: 1.2, blur: 0, saturate: 1.35, grayscale: 0, sepia: 0, hueRotate: 195 },
  };

  STUDIO.FULL_PRESETS = {
    "Winter Cyber": {
      dots: ["#38bdf8", "#e0f2fe"],
      cfg: {
        fxEnabled: true, effect: "snow", effectOpacity: 0.85, effectDensity: 95, effectSpeed: 1.0, effectSize: 1.1, effectColor: "#e0f2fe",
        accentColor: "#38bdf8", headingColor: "#7dd3fc", bodyTextColor: "", sidebarTextColor: "#bae6fd", codeTextColor: "#38bdf8", linkColor: "#38bdf8",
        borderGlow: 8, glowMode: "breathing", vignette: 25, tintColor: "#0c4a6e", tintOpacity: 0.1, crtScanlines: false,
        opacity: 0.24, blendMode: "screen", blur: 1, brightness: 1.0, contrast: 1.05, saturate: 1.1, grayscale: 0, sepia: 0, hueRotate: 0,
      },
    },
    "Matrix Hacker": {
      dots: ["#22c55e", "#052e16"],
      cfg: {
        fxEnabled: true, effect: "matrix", effectOpacity: 0.75, effectDensity: 80, effectSpeed: 1.15, effectSize: 1.0, effectColor: "#22c55e",
        accentColor: "#22c55e", headingColor: "#4ade80", bodyTextColor: "#bbf7d0", sidebarTextColor: "#86efac", codeTextColor: "#22c55e", linkColor: "#4ade80",
        fontFamily: "Consolas, monospace", borderGlow: 10, glowMode: "static", vignette: 35, tintColor: "#052e16", tintOpacity: 0.14, crtScanlines: true,
        opacity: 0.2, blendMode: "screen", blur: 0, brightness: 0.85, contrast: 1.15, saturate: 1.2, grayscale: 0, sepia: 0, hueRotate: 0,
      },
    },
    "Sakura Dream": {
      dots: ["#f472b6", "#fbcfe8"],
      cfg: {
        fxEnabled: true, effect: "sakura", effectOpacity: 0.85, effectDensity: 60, effectSpeed: 0.9, effectSize: 1.2, effectColor: "#f9a8d4",
        accentColor: "#f472b6", headingColor: "#fbcfe8", bodyTextColor: "", sidebarTextColor: "#f9a8d4", codeTextColor: "#f472b6", linkColor: "#f472b6",
        fontFamily: "default", borderGlow: 10, glowMode: "breathing", vignette: 20, tintColor: "#500724", tintOpacity: 0.08, crtScanlines: false,
        opacity: 0.26, blendMode: "screen", blur: 2, brightness: 1.0, contrast: 1.0, saturate: 1.2, grayscale: 0, sepia: 0, hueRotate: 0,
      },
    },
    "Inferno Embers": {
      dots: ["#f97316", "#431407"],
      cfg: {
        fxEnabled: true, effect: "embers", effectOpacity: 0.9, effectDensity: 85, effectSpeed: 1.2, effectSize: 1.1, effectColor: "#fb923c",
        accentColor: "#f97316", headingColor: "#fdba74", bodyTextColor: "", sidebarTextColor: "#fed7aa", codeTextColor: "#fb923c", linkColor: "#fb923c",
        fontFamily: "default", borderGlow: 12, glowMode: "breathing", vignette: 40, tintColor: "#431407", tintOpacity: 0.12, crtScanlines: false,
        opacity: 0.26, blendMode: "screen", blur: 0, brightness: 0.95, contrast: 1.15, saturate: 1.3, grayscale: 0, sepia: 0, hueRotate: 0,
      },
    },
    "Lo-Fi Night": {
      dots: ["#c084fc", "#3b0764"],
      cfg: {
        fxEnabled: true, effect: "fireflies", effectOpacity: 0.85, effectDensity: 55, effectSpeed: 0.8, effectSize: 1.2, effectColor: "#f5d0fe",
        accentColor: "#c084fc", headingColor: "#e9d5ff", bodyTextColor: "", sidebarTextColor: "#d8b4fe", codeTextColor: "#c084fc", linkColor: "#c084fc",
        fontFamily: "default", borderGlow: 10, glowMode: "static", vignette: 35, tintColor: "#3b0764", tintOpacity: 0.12, crtScanlines: false,
        opacity: 0.28, blendMode: "screen", blur: 3, brightness: 0.95, contrast: 1.0, saturate: 1.25, grayscale: 0, sepia: 0, hueRotate: 0,
      },
    },
    "RGB Gamer": {
      dots: ["#ec4899", "#38bdf8"],
      cfg: {
        fxEnabled: true, effect: "stars", effectOpacity: 0.8, effectDensity: 90, effectSpeed: 1.1, effectSize: 1.1, effectColor: "#ffffff",
        accentColor: "#38bdf8", headingColor: "", bodyTextColor: "", sidebarTextColor: "", codeTextColor: "", linkColor: "",
        glowMode: "rainbow", borderGlow: 14, vignette: 25, tintColor: "#000000", tintOpacity: 0, crtScanlines: false,
        opacity: 0.24, blendMode: "screen", blur: 0, brightness: 1.0, contrast: 1.1, saturate: 1.25, grayscale: 0, sepia: 0, hueRotate: 0,
      },
    },
    "Cyberpunk Neon": {
      dots: ["#e879f9", "#22d3ee"],
      cfg: {
        fxEnabled: true, effect: "neon-grid", effectOpacity: 0.55, effectDensity: 60, effectSpeed: 1.2, effectSize: 1.0, effectColor: "#e879f9",
        accentColor: "#22d3ee", headingColor: "#f0abfc", bodyTextColor: "", sidebarTextColor: "#67e8f9", codeTextColor: "#22d3ee", linkColor: "#e879f9",
        borderGlow: 12, glowMode: "breathing", vignette: 30, tintColor: "#2e1065", tintOpacity: 0.1, crtScanlines: true,
        opacity: 0.24, blendMode: "screen", blur: 0, brightness: 1.05, contrast: 1.2, saturate: 1.4, grayscale: 0, sepia: 0, hueRotate: 0,
      },
    },
    "Deep Ocean": {
      dots: ["#06b6d4", "#083344"],
      cfg: {
        fxEnabled: true, effect: "bubbles", effectOpacity: 0.75, effectDensity: 65, effectSpeed: 0.9, effectSize: 1.1, effectColor: "#67e8f9",
        accentColor: "#06b6d4", headingColor: "#a5f3fc", bodyTextColor: "", sidebarTextColor: "#67e8f9", codeTextColor: "#22d3ee", linkColor: "#22d3ee",
        borderGlow: 8, glowMode: "static", vignette: 30, tintColor: "#083344", tintOpacity: 0.14, crtScanlines: false,
        opacity: 0.24, blendMode: "screen", blur: 1, brightness: 0.95, contrast: 1.05, saturate: 1.15, grayscale: 0, sepia: 0, hueRotate: 0,
      },
    },
    "Golden Sunset": {
      dots: ["#fbbf24", "#7c2d12"],
      cfg: {
        fxEnabled: true, effect: "constellation", mouseReact: "repel", effectOpacity: 0.65, effectDensity: 65, effectSpeed: 0.7, effectSize: 1.0, effectColor: "#fde68a",
        accentColor: "#f59e0b", headingColor: "#fde68a", bodyTextColor: "", sidebarTextColor: "#fcd34d", codeTextColor: "#fbbf24", linkColor: "#f59e0b",
        borderGlow: 8, glowMode: "static", vignette: 25, tintColor: "#451a03", tintOpacity: 0.1, crtScanlines: false,
        opacity: 0.24, blendMode: "screen", blur: 0, brightness: 1.0, contrast: 1.05, saturate: 1.2, grayscale: 0, sepia: 25, hueRotate: 0,
      },
    },
    "Retro CRT": {
      dots: ["#a3e635", "#18181b"],
      cfg: {
        fxEnabled: true, effect: "rain", effectOpacity: 0.45, effectDensity: 70, effectSpeed: 1.2, effectSize: 0.9, effectColor: "#bef264",
        accentColor: "#a3e635", headingColor: "#d9f99d", bodyTextColor: "#ecfccb", sidebarTextColor: "#bef264", codeTextColor: "#a3e635", linkColor: "#a3e635",
        fontFamily: "Consolas, monospace", borderGlow: 6, glowMode: "static", vignette: 45, tintColor: "#1a2e05", tintOpacity: 0.1, crtScanlines: true,
        opacity: 0.2, blendMode: "screen", blur: 0, brightness: 0.9, contrast: 1.2, saturate: 0.9, grayscale: 30, sepia: 0, hueRotate: 0,
      },
    },
    "Nordic Frost": {
      dots: ["#94a3b8", "#e2e8f0"],
      cfg: {
        fxEnabled: true, effect: "snow", effectOpacity: 0.65, effectDensity: 55, effectSpeed: 0.75, effectSize: 0.9, effectColor: "#f1f5f9",
        accentColor: "#94a3b8", headingColor: "#f8fafc", bodyTextColor: "", sidebarTextColor: "#cbd5e1", codeTextColor: "#93c5fd", linkColor: "#cbd5e1",
        borderGlow: 4, glowMode: "static", vignette: 15, tintColor: "#0f172a", tintOpacity: 0.06, crtScanlines: false,
        opacity: 0.2, blendMode: "screen", blur: 2, brightness: 1.0, contrast: 1.0, saturate: 0.75, grayscale: 20, sepia: 0, hueRotate: 0,
      },
    },
    "Clean Minimal": {
      dots: ["#60a5fa", "#1e293b"],
      cfg: {
        fxEnabled: false, effect: "none", vignette: 0, tintOpacity: 0, crtScanlines: false,
        fontFamily: "default", fontScale: 100, letterSpacing: 0, accentColor: "#60a5fa", borderGlow: 0, glowMode: "static",
        headingColor: "", bodyTextColor: "", sidebarTextColor: "", codeTextColor: "", linkColor: "", customCss: "",
        opacity: 0.18, blendMode: "screen", blur: 0, brightness: 1.0, contrast: 1.0, saturate: 1.0, grayscale: 0, sepia: 0, hueRotate: 0,
      },
    },
  };
})();
