(function (root, factory) {
  const api =
    typeof module === "object" && module.exports
      ? factory(require("./quotes.js"))
      : factory(root.MirageQuotes);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.MirageCore = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (quoteData) {
  "use strict";

  if (!quoteData || !Array.isArray(quoteData.QUOTES)) {
    throw new Error("MirageQuotes 未能加载");
  }
  const { QUOTES, QUOTE_KINDS } = quoteData;

  const ENGINES = Object.freeze({
    bing: {
      name: "Bing",
      badge: "b",
      tint: "#67e8d5",
      icon: "assets/engines/bing.svg",
      url: "https://www.bing.com/search?q=",
      prefixes: ["bing", "必应"]
    },
    google: {
      name: "Google",
      badge: "G",
      tint: "#ffd27d",
      icon: "assets/engines/google.svg",
      url: "https://www.google.com/search?q=",
      prefixes: ["g", "google", "谷歌"]
    },
    baidu: {
      name: "百度",
      badge: "百",
      tint: "#93b8ff",
      icon: "assets/engines/baidu.svg",
      url: "https://www.baidu.com/s?wd=",
      prefixes: ["b", "bd", "baidu", "百度"]
    },
    duckduckgo: {
      name: "DuckDuckGo",
      badge: "D",
      tint: "#ffad7a",
      icon: "assets/engines/duckduckgo.svg",
      url: "https://duckduckgo.com/?q=",
      prefixes: ["d", "dd", "ddg", "duckduckgo"]
    }
  });

  const SCENES = Object.freeze({
    winter: {
      name: "雪湖",
      image: "assets/wallpapers/winter-lake.webp",
      preview: 'url("assets/wallpapers/winter-lake-thumb.webp")'
    },
    forest: {
      name: "林光",
      image: "assets/wallpapers/sunlit-forest.webp",
      preview: 'url("assets/wallpapers/sunlit-forest-thumb.webp")'
    },
    mist: {
      name: "雾山",
      image: "assets/wallpapers/misty-ridge.webp",
      preview: 'url("assets/wallpapers/misty-ridge-thumb.webp")'
    },
    fjord: {
      name: "峡湾",
      image: "assets/wallpapers/blue-fjord.webp",
      preview: 'url("assets/wallpapers/blue-fjord-thumb.webp")'
    },
    meadow: {
      name: "暮野",
      image: "assets/wallpapers/golden-meadow.webp",
      preview: 'url("assets/wallpapers/golden-meadow-thumb.webp")'
    },
    starfall: {
      name: "星河流转",
      live: "starfall",
      preview:
        "radial-gradient(85% 70% at 72% 26%, #4a4cff 0%, transparent 58%), radial-gradient(70% 60% at 20% 80%, #16a6c9 0%, transparent 60%), linear-gradient(155deg, #040612 0%, #121435 48%, #281443 100%)"
    },
    "aurora-live": {
      name: "极夜流光",
      live: "aurora-live",
      preview:
        "radial-gradient(90% 70% at 22% 30%, #4dffbc 0%, transparent 48%), radial-gradient(70% 65% at 70% 38%, #786aff 0%, transparent 55%), linear-gradient(180deg, #04101f 0%, #0b2d3c 65%, #030b12 100%)"
    },
    "neon-rain": {
      name: "雨夜霓虹",
      live: "neon-rain",
      preview:
        "radial-gradient(40% 38% at 25% 52%, #ff69c8 0%, transparent 70%), radial-gradient(38% 36% at 72% 48%, #53ddff 0%, transparent 72%), radial-gradient(34% 28% at 55% 68%, #ffbc7d 0%, transparent 70%), linear-gradient(180deg, #080a1a 0%, #1c0d2a 58%, #080711 100%)"
    },
    aurora: {
      name: "极光",
      preview:
        "radial-gradient(120% 120% at 15% 12%, #5ff2d1 0%, transparent 40%), radial-gradient(100% 100% at 88% 15%, #8b8dff 0%, transparent 45%), radial-gradient(110% 110% at 80% 92%, #ff7a96 0%, transparent 45%), linear-gradient(135deg, #051a24 0%, #0d1738 45%, #251338 100%)"
    },
    dawn: {
      name: "晨曦",
      preview:
        "radial-gradient(115% 115% at 15% 14%, #ffc078 0%, transparent 42%), radial-gradient(95% 100% at 88% 18%, #ff7fa3 0%, transparent 45%), radial-gradient(105% 110% at 76% 94%, #b596ff 0%, transparent 45%), linear-gradient(135deg, #2c1739 0%, #4d2251 48%, #74324b 100%)"
    },
    tide: {
      name: "潮汐",
      preview:
        "radial-gradient(120% 120% at 14% 12%, #67f2e3 0%, transparent 42%), radial-gradient(100% 100% at 88% 18%, #33b7ff 0%, transparent 45%), radial-gradient(115% 115% at 76% 92%, #6f8cff 0%, transparent 45%), linear-gradient(135deg, #031925 0%, #052a3c 48%, #0c254b 100%)"
    },
    dusk: {
      name: "暮色",
      preview:
        "radial-gradient(120% 120% at 15% 12%, #ffad6b 0%, transparent 42%), radial-gradient(100% 100% at 88% 16%, #d67bff 0%, transparent 45%), radial-gradient(115% 115% at 77% 92%, #ff6188 0%, transparent 45%), linear-gradient(135deg, #180d2b 0%, #2b153f 48%, #471d39 100%)"
    },
    "anime-hills": {
      name: "樱丘",
      image: "assets/wallpapers/anime-hills.webp",
      preview: 'url("assets/wallpapers/anime-hills-thumb.webp")',
      anime: "hills",
      group: "anime"
    },
    "anime-coast": {
      name: "汐岸",
      image: "assets/wallpapers/anime-coast.webp",
      preview: 'url("assets/wallpapers/anime-coast-thumb.webp")',
      anime: "coast",
      group: "anime"
    },
    "anime-night": {
      name: "星湖",
      image: "assets/wallpapers/anime-night.webp",
      preview: 'url("assets/wallpapers/anime-night-thumb.webp")',
      anime: "night",
      group: "anime"
    },
    // v0.12: four more anime presets. `video` is reserved for a real
    // animated wallpaper (assets/wallpapers/<name>.mp4): the page swaps it in
    // only after the file actually loads, and silently falls back to the
    // still WebP + Canvas effects when the mp4 is missing or fails to decode.
    "anime-sky": {
      name: "云屿",
      image: "assets/wallpapers/anime-sky.webp",
      video: "assets/wallpapers/anime-sky.mp4",
      preview: 'url("assets/wallpapers/anime-sky-thumb.webp")',
      anime: "sky",
      group: "anime"
    },
    jiangnan: {
      name: "江南",
      image: "assets/wallpapers/jiangnan.webp",
      video: "assets/wallpapers/jiangnan.mp4",
      preview: 'url("assets/wallpapers/jiangnan-thumb.webp")',
      anime: "jiangnan",
      group: "anime"
    },
    "palace-snow": {
      name: "雪宫",
      image: "assets/wallpapers/palace-snow.webp",
      video: "assets/wallpapers/palace-snow.mp4",
      preview: 'url("assets/wallpapers/palace-snow-thumb.webp")',
      anime: "palace",
      group: "anime"
    },
    "forest-shrine": {
      name: "森社",
      image: "assets/wallpapers/forest-shrine.webp",
      preview: 'url("assets/wallpapers/forest-shrine-thumb.webp")',
      anime: "shrine",
      group: "anime"
    },
    // v0.11: 「玉兰庭」. Registered right after the four v0.12 anime presets so
    // the v1 scene order (星湖 → 玉兰庭) and the anime grid / cycle keep their
    // documented positions.
    "magnolia-court": {
      name: "玉兰庭",
      image: "assets/wallpapers/magnolia-court.webp",
      preview: 'url("assets/wallpapers/magnolia-court-thumb.webp")',
      anime: "magnolia",
      group: "anime"
    },
    // v0.15: two real anime video loops (character close-ups). Same fallback
    // rules as the other video scenes: the mp4 is swapped in only after it
    // loads, the still WebP + a quiet Canvas effect otherwise. `subject: true`
    // moves the hero block left so the character on the right stays visible.
    "anime-girl": {
      name: "蝶影",
      image: "assets/wallpapers/anime-girl.webp",
      video: "assets/wallpapers/anime-girl.mp4",
      preview: 'url("assets/wallpapers/anime-girl-thumb.webp")',
      anime: "butterfly",
      group: "anime",
      subject: true
    },
    "anime-girl2": {
      name: "蝶影夜",
      image: "assets/wallpapers/anime-girl2.webp",
      video: "assets/wallpapers/anime-girl2.mp4",
      preview: 'url("assets/wallpapers/anime-girl2-thumb.webp")',
      anime: "butterfly-night",
      group: "anime",
      subject: true
    },
    // v0.15.1: 「岁末」 — an embossed-paper snow-night courtyard card with the
    // vertical 「岁末安好」 calligraphy. The scene sits in its own 「中式」 group
    // in the settings panel and runs the dedicated `suimo` Canvas effect
    // (falling snow, breathing lantern glow, twinkling firework sparks). It
    // still uses the shared anime pipeline (type "anime"), so the video layer
    // and Canvas rules apply; `video` points at assets/wallpapers/suimo.mp4
    // and a missing / broken mp4 falls back to the still WebP + Canvas effect
    // exactly like the other video scenes.
    suimo: {
      name: "岁末",
      image: "assets/wallpapers/suimo.webp",
      video: "assets/wallpapers/suimo.mp4",
      preview: 'url("assets/wallpapers/suimo-thumb.webp")',
      anime: "suimo",
      group: "chinese"
    }
  });

  const DEFAULT_SHORTCUTS = Object.freeze([
    { id: "github", title: "GitHub", url: "https://github.com/" },
    { id: "mdn", title: "MDN", url: "https://developer.mozilla.org/zh-CN/" },
    { id: "zhihu", title: "知乎", url: "https://www.zhihu.com/" },
    { id: "bilibili", title: "哔哩哔哩", url: "https://www.bilibili.com/" }
  ]);

  /**
   * Keyboard shortcuts shown in the help panel (? or 设置 → 快捷键 → 查看全部).
   * `when` is a short note about when the key does nothing.
   */
  const SHORTCUT_HELP = Object.freeze({
    focus: Object.freeze([
      { keys: ["/"], label: "聚焦搜索框", note: "输入框聚焦或对话框打开时不触发" },
      { keys: ["1", "…", "9"], label: "打开第 1–9 个快捷入口", note: "可在设置里关闭" },
      { keys: ["?"], label: "打开这张快捷键说明", note: "输入框聚焦时不触发" },
      { keys: ["Esc"], label: "收起建议 / 清空搜索 / 关闭对话框" }
    ]),
    search: Object.freeze([
      { keys: ["↑", "↓"], label: "在搜索建议间移动" },
      { keys: ["Enter"], label: "搜索当前输入或选中的建议" },
      { keys: ["Esc"], label: "先收起建议，再按一次清空输入" },
      { keys: ["g", "空格"], label: "引擎前缀：g / b / d / bing 等，换成对应引擎搜索", note: "可在设置里关闭" }
    ]),
    scenes: Object.freeze([
      { keys: ["Tab"], label: "聚焦到换景按钮，回车换下一张风景" },
      { keys: ["Esc"], label: "关闭对话框或收起引擎菜单" }
    ])
  });

  /**
   * Validates a user-supplied video file. Accepts only local MP4 / WebM
   * (and rejects everything else, including oversized files) so the page can
   * explain exactly what is wrong before touching IndexedDB.
   */
  const VIDEO_TYPES = Object.freeze(["video/mp4", "video/webm"]);

  function validateVideoFile(file) {
    if (!file || typeof file !== "object") {
      return { ok: false, error: "请选择 MP4 或 WebM 视频" };
    }
    const type = typeof file.type === "string" ? file.type.toLowerCase() : "";
    const name = typeof file.name === "string" ? file.name : "";
    const byType = VIDEO_TYPES.includes(type);
    const byName = /\.(mp4|webm)$/i.test(name);
    if (!byType && !byName) {
      return { ok: false, error: "请选择 MP4 或 WebM 视频" };
    }
    if (typeof file.size === "number" && file.size > LIMITS.maxVideoBytes) {
      const mb = Math.round(LIMITS.maxVideoBytes / (1024 * 1024));
      return { ok: false, error: "视频超过 " + mb + " MB，请压缩后再试" };
    }
    if (typeof file.size === "number" && file.size <= 0) {
      return { ok: false, error: "视频文件是空的" };
    }
    return { ok: true, type: byType ? type : /\.webm$/i.test(name) ? "video/webm" : "video/mp4" };
  }

  const LIMITS = Object.freeze({
    maxShortcuts: 12,
    maxTitleLength: 28,
    maxUrlLength: 2048,
    minBlur: 8,
    maxBlur: 40,
    minDim: 0,
    maxDim: 60,
    minVeil: 0,
    maxVeil: 60,
    maxWallpaperBytes: 12 * 1024 * 1024,
    maxVideoBytes: 48 * 1024 * 1024,
    maxFavorites: 22,
    maxNotes: 24,
    maxNoteLength: 200
  });

  const SETTINGS_VERSION = 5;

  /**
   * Default background veil (0–60): how strongly the full-screen shade layer
   * darkens the wallpaper. v0.15 keeps the artwork crisp, so the default is a
   * light edge-only gradient instead of the old full-coverage veil.
   */
  const DEFAULT_SCENE_VEIL = 25;

  /** Allowed intervals (minutes) for the optional automatic wallpaper rotation. */
  const ROTATE_INTERVALS = Object.freeze([5, 15, 30, 60, 180, 1440]);

  /**
   * v0.15.2 「流畅模式」: when on (the default) every glass surface drops its
   * backdrop-filter blur and falls back to a translucent tint, video scenes do
   * not stack a Canvas layer on top of the playing video, and the background
   * drift animations stop. It does not disable the user's 「背景动效」 switch.
   */
  const DEFAULT_SETTINGS = Object.freeze({
    version: SETTINGS_VERSION,
    engine: "bing",
    scene: "winter",
    backgroundMode: "scene",
    showClock: true,
    use24Hour: true,
    showSeconds: false,
    showShortcuts: true,
    showQuote: true,
    showLunar: true,
    showNotes: false,
    glassBlur: 20,
    sceneDim: 12,
    sceneVeil: DEFAULT_SCENE_VEIL,
    motion: true,
    smoothMode: true,
    searchSuggestions: true,
    searchPrefixes: true,
    shortcutKeys: true,
    rotateWallpaper: false,
    rotateInterval: 30,
    rotateFavoritesOnly: false,
    scenes: [],
    shortcuts: DEFAULT_SHORTCUTS
  });

  const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

  function isPlainObject(value) {
    return Object.prototype.toString.call(value) === "[object Object]";
  }

  function cloneDefaults() {
    return {
      ...DEFAULT_SETTINGS,
      scenes: [],
      shortcuts: DEFAULT_SHORTCUTS.map((shortcut) => ({ ...shortcut }))
    };
  }

  function makeId() {
    return (
      "s-" +
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2, 7)
    );
  }

  /**
   * Accepts a bare domain or an http(s) URL and returns a normalized href.
   * Anything else (javascript:, data:, credentials, malformed input) is rejected.
   */
  function normalizeUrl(input) {
    if (typeof input !== "string") return null;
    let value = input.trim();
    if (!value || value.length > LIMITS.maxUrlLength) return null;

    if (/^https?:\/\//i.test(value)) {
      // Already an absolute http(s) URL.
    } else if (value.startsWith("//")) {
      value = "https:" + value;
    } else if (
      /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value) &&
      !/^[a-zA-Z0-9.-]+:\d+(?:[/?#]|$)/.test(value)
    ) {
      // A non-http scheme. A host with a port (example.com:8080) is not a scheme.
      return null;
    } else {
      value = "https://" + value;
    }

    let url;
    try {
      url = new URL(value);
    } catch {
      return null;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname) return null;
    if (url.username || url.password) return null;
    return url.href;
  }

  function titleFromUrl(url) {
    try {
      const parsed = new URL(url);
      return parsed.hostname.replace(/^www\./i, "") || "快捷入口";
    } catch {
      return "快捷入口";
    }
  }

  function normalizeTitle(input, fallback) {
    let title = typeof input === "string" ? input.replace(/\s+/g, " ").trim() : "";
    if (!title) title = fallback || "快捷入口";
    const chars = Array.from(title);
    if (chars.length > LIMITS.maxTitleLength) {
      title = chars.slice(0, LIMITS.maxTitleLength).join("").trim();
    }
    return title || "快捷入口";
  }

  function normalizeShortcut(raw) {
    if (!isPlainObject(raw)) return null;
    const url = normalizeUrl(raw.url);
    if (!url) return null;
    const id =
      typeof raw.id === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(raw.id)
        ? raw.id
        : makeId();
    return {
      id,
      title: normalizeTitle(raw.title, titleFromUrl(url)),
      url
    };
  }

  function clampNumber(value, min, max, fallback) {
    if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
    return Math.min(max, Math.max(min, Math.round(value)));
  }

  function normalizeSettings(raw) {
    const settings = cloneDefaults();
    if (!isPlainObject(raw)) return settings;
    const rawVersion =
      typeof raw.version === "number" ? raw.version : SETTINGS_VERSION;

    if (typeof raw.engine === "string" && hasOwn(ENGINES, raw.engine)) {
      settings.engine = raw.engine;
    }
    if (typeof raw.scene === "string" && hasOwn(SCENES, raw.scene)) {
      settings.scene = raw.scene;
    }
    // v0.5 and earlier stored the old "aurora" default explicitly. Move those
    // untouched defaults to the new built-in photo, while settings already
    // written at v2 keep an explicitly chosen aurora scene.
    if (rawVersion < 2 && settings.scene === "aurora") {
      settings.scene = "winter";
    }
    if (raw.backgroundMode === "scene" || raw.backgroundMode === "custom") {
      settings.backgroundMode = raw.backgroundMode;
    }

    for (const key of [
      "showClock",
      "use24Hour",
      "showSeconds",
      "showShortcuts",
      "showQuote",
      "showLunar",
      "showNotes",
      "motion",
      "smoothMode",
      "searchSuggestions",
      "searchPrefixes",
      "shortcutKeys",
      "rotateWallpaper",
      "rotateFavoritesOnly"
    ]) {
      if (typeof raw[key] === "boolean") settings[key] = raw[key];
    }

    // v4 → v5: older settings carried the heavier full-coverage veil
    // (sceneDim 22 + glassBlur 26). Keep customised values, but lift the
    // untouched old defaults to the new lighter ones.
    if (rawVersion < 5) {
      if (raw.sceneDim === 22) raw = { ...raw, sceneDim: 12 };
      if (raw.glassBlur === 26) raw = { ...raw, glassBlur: 20 };
    }

    settings.glassBlur = clampNumber(
      raw.glassBlur,
      LIMITS.minBlur,
      LIMITS.maxBlur,
      settings.glassBlur
    );
    settings.sceneDim = clampNumber(
      raw.sceneDim,
      LIMITS.minDim,
      LIMITS.maxDim,
      settings.sceneDim
    );
    settings.sceneVeil = clampNumber(
      raw.sceneVeil,
      LIMITS.minVeil,
      LIMITS.maxVeil,
      settings.sceneVeil
    );
    if (
      typeof raw.rotateInterval === "number" &&
      ROTATE_INTERVALS.includes(raw.rotateInterval)
    ) {
      settings.rotateInterval = raw.rotateInterval;
    }

    // Favourite scenes (轮换只在收藏中): de-duplicated, built-in scenes only.
    if (Array.isArray(raw.scenes)) {
      const favorites = [];
      const seen = new Set();
      for (const item of raw.scenes) {
        if (typeof item !== "string" || !hasOwn(SCENES, item)) continue;
        if (seen.has(item)) continue;
        seen.add(item);
        favorites.push(item);
        if (favorites.length >= LIMITS.maxFavorites) break;
      }
      settings.scenes = favorites;
    }

    if (Array.isArray(raw.shortcuts)) {
      const list = [];
      const usedIds = new Set();
      const usedUrls = new Set();
      for (const item of raw.shortcuts) {
        if (list.length >= LIMITS.maxShortcuts) break;
        const shortcut = normalizeShortcut(item);
        if (!shortcut) continue;
        if (usedIds.has(shortcut.id)) shortcut.id = makeId();
        if (usedUrls.has(shortcut.url)) continue;
        usedIds.add(shortcut.id);
        usedUrls.add(shortcut.url);
        list.push(shortcut);
      }
      settings.shortcuts = list;
    }

    settings.version = SETTINGS_VERSION;
    return settings;
  }

  function looksLikeHost(input) {
    if (!input || /\s/.test(input)) return false;
    const authority = input.split(/[/?#]/, 1)[0];
    if (/^localhost(?::\d{1,5})?$/i.test(authority)) return true;
    if (/^(?:\d{1,3}\.){3}\d{1,3}(?::\d{1,5})?$/.test(authority)) return true;
    if (/^\[[0-9a-f:.]+\](?::\d{1,5})?$/i.test(authority)) return true;
    return /^(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?\.)+[\p{L}]{2,63}(?::\d{1,5})?$/u.test(
      authority
    );
  }

  /**
   * Turns the search box value into a destination:
   * an http(s) URL when it clearly is one, otherwise a search on the chosen engine.
   */
  function getSceneType(sceneKey) {
    const scene = hasOwn(SCENES, sceneKey) ? SCENES[sceneKey] : SCENES.winter;
    if (scene.live) return "live";
    if (scene.anime) return "anime";
    if (scene.image) return "photo";
    return "gradient";
  }

  /**
   * Settings-panel group of a scene: "photos" | "anime" | "chinese" | "live" | "gradients".
   * "anime" scenes also ship a still image, so they are checked before photos.
   * "chinese" (v0.15.1, 「岁末」) uses the same Canvas effect pipeline but is
   * listed as its own 「中式」 group.
   */
  function getSceneGroup(sceneKey) {
    const scene = hasOwn(SCENES, sceneKey) ? SCENES[sceneKey] : null;
    if (!scene) return null;
    if (scene.group === "chinese") return "chinese";
    if (scene.group === "anime" || scene.anime) return "anime";
    if (scene.live) return "live";
    if (scene.image) return "photos";
    return "gradients";
  }

  /**
   * Whether a scene is a character close-up whose main subject sits on the
   * right side of the frame. The page shifts the hero block left and keeps the
   * bottom quote card narrow & low so the face stays visible.
   */
  function isSubjectScene(sceneKey) {
    return Boolean(hasOwn(SCENES, sceneKey) && SCENES[sceneKey].subject);
  }

  /**
   * Order in which scenes are cycled by "换一张风景" and the automatic
   * rotation. With `favoritesOnly` the pool is the user's favourite scenes
   * (in built-in order); an empty or missing pool falls back to every scene.
   * The current scene is kept as the anchor so the next scene is the one
   * following it in the pool (or the first when the current is not in it).
   */
  function getSceneCycle(settingsLike, options = {}) {
    const all = Object.keys(SCENES);
    const raw = settingsLike && Array.isArray(settingsLike.scenes) ? settingsLike.scenes : [];
    const favorites = all.filter((key) => raw.includes(key));
    if (options.favoritesOnly && favorites.length) return favorites;
    return all;
  }

  /**
   * Next scene after `current` inside the cycle pool. `backgroundMode` is
   * taken into account: a custom background starts the cycle from the first
   * scene. Returns "" when the pool is empty.
   */
  function getNextScene(current, settingsLike, options = {}) {
    const pool = getSceneCycle(settingsLike, options);
    if (!pool.length) return "";
    const custom = settingsLike && settingsLike.backgroundMode === "custom";
    const index = custom ? -1 : pool.indexOf(current);
    return pool[(index + 1) % pool.length];
  }

  /**
   * Toggles a scene in/out of the favourites list, returning a new array in
   * built-in scene order. Non-scene ids are ignored; the list is capped.
   */
  function toggleFavoriteScene(list, sceneKey) {
    const current = Array.isArray(list) ? list.filter((key) => hasOwn(SCENES, key)) : [];
    if (!hasOwn(SCENES, sceneKey)) return current;
    if (current.includes(sceneKey)) {
      return current.filter((key) => key !== sceneKey);
    }
    // Cap at maxFavorites: adding beyond the cap is a no-op.
    if (current.length >= LIMITS.maxFavorites) return current;
    const next = [...current, sceneKey];
    const order = Object.keys(SCENES);
    return next.filter((key, index) => next.indexOf(key) === index).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  }

  /**
   * The bundled animated wallpaper (mp4) declared for a scene, or "" when the
   * scene only has a still image. The file is optional: callers must still
   * fall back to the still image when the mp4 is missing or fails to load.
   */
  function getSceneVideo(sceneKey) {
    const scene = hasOwn(SCENES, sceneKey) ? SCENES[sceneKey] : null;
    if (!scene || typeof scene.video !== "string") return "";
    const value = scene.video.trim();
    if (!value || /^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith("//")) {
      return "";
    }
    return value;
  }

  /**
   * Whether the bundled mp4 for a scene is actually present in the extension
   * package (Node / build-time check). Browsers cannot list extension files
   * synchronously, so the page instead relies on the video element's
   * `error` event — a missing file fails there and falls back to the still.
   */
  function hasSceneVideo(sceneKey) {
    const video = getSceneVideo(sceneKey);
    if (!video) return false;
    const scene = SCENES[sceneKey];
    const image = typeof scene.image === "string" ? scene.image : "";
    if (!image || !video.startsWith(image.slice(0, image.lastIndexOf("/") + 1))) {
      return false;
    }
    if (typeof require !== "function") return false;
    try {
      const nodeFs = require("node:fs");
      const nodePath = require("node:path");
      const file = nodePath.join(__dirname, "..", video);
      return nodeFs.existsSync(file) && nodeFs.statSync(file).size > 1024;
    } catch {
      return false;
    }
  }

  /**
   * Returns the explicitly navigable http(s) URL for raw input, or null when
   * it should be treated as a search query.
   */
  function navigationTarget(rawQuery) {
    const raw = typeof rawQuery === "string" ? rawQuery.trim() : "";
    if (!raw) return null;
    if (/^https?:\/\//i.test(raw)) {
      return normalizeUrl(raw);
    } else if (looksLikeHost(raw)) {
      return normalizeUrl(raw);
    } else if (raw.startsWith("//") && looksLikeHost(raw.slice(2))) {
      return normalizeUrl(raw);
    }
    return null;
  }

  const PREFIX_LOOKUP = (() => {
    const map = new Map();
    for (const [key, engine] of Object.entries(ENGINES)) {
      for (const prefix of engine.prefixes || []) {
        map.set(prefix.toLowerCase(), key);
      }
    }
    return map;
  })();

  /**
   * Parses a leading search-engine shortcut such as "g 关键词" or "b 首页".
   * Returns { engine, query } where query may be "" for a bare prefix written
   * as a word of its own ("g " / "bing"), or null when the input is not a
   * prefix (so it can be searched as-is).
   */
  function parseSearchPrefix(rawQuery) {
    const raw = typeof rawQuery === "string" ? rawQuery : "";
    const trimmed = raw.replace(/^\s+/, "");
    if (!trimmed) return null;
    const match = /^(\S+)(?:\s+([\s\S]*))?$/.exec(trimmed);
    if (!match) return null;
    const key = match[1].toLowerCase();
    const engine = PREFIX_LOOKUP.get(key);
    if (!engine) return null;
    const query = (match[2] || "").trim();
    const hasSpace = /\s/.test(trimmed.slice(match[1].length));
    if (!query) {
      // A bare prefix is only a hint when it was written as a word of its own
      // ("g "), never for a lone Latin letter that is a real query.
      if (hasSpace || match[1].length > 1 || !/^[a-z]$/i.test(match[1])) {
        return { engine, query: "" };
      }
      return null;
    }
    return { engine, query };
  }

  function resolveQuery(rawQuery, engineKey, options = {}) {
    const raw = typeof rawQuery === "string" ? rawQuery.trim() : "";
    if (!raw) return null;
    let engineName = hasOwn(ENGINES, engineKey) ? engineKey : "bing";
    let query = raw;
    if (options.prefixes !== false) {
      const prefix = parseSearchPrefix(raw);
      if (prefix && prefix.query) {
        engineName = prefix.engine;
        query = prefix.query;
      }
    }
    const engine = ENGINES[engineName];
    const target = navigationTarget(query);
    if (target) return target;
    return engine.url + encodeURIComponent(query);
  }

  function getClockParts(date, use24Hour, showSeconds = false) {
    const hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = showSeconds
      ? ":" + String(date.getSeconds()).padStart(2, "0")
      : "";
    if (use24Hour) {
      return {
        main: String(hours).padStart(2, "0") + ":" + minutes,
        period: "",
        seconds: seconds ? seconds.slice(1) : "",
        rawSeconds: String(date.getSeconds()).padStart(2, "0")
      };
    }
    return {
      main: (hours % 12 || 12) + ":" + minutes,
      period: hours < 12 ? "上午" : "下午",
      seconds: seconds ? seconds.slice(1) : "",
      rawSeconds: String(date.getSeconds()).padStart(2, "0")
    };
  }

  function getGreeting(hour) {
    if (hour < 5) return "夜深了";
    if (hour < 9) return "早上好";
    if (hour < 12) return "上午好";
    if (hour < 14) return "中午好";
    if (hour < 18) return "下午好";
    if (hour < 23) return "晚上好";
    return "夜深了";
  }

  function getDateLabel(date) {
    return (
      (date.getMonth() + 1) +
      "月" +
      date.getDate() +
      "日 · 星期" +
      "日一二三四五六"[date.getDay()]
    );
  }

  /**
   * Picks one quote uniformly from the built-in collection.
   * Pass `excludeId` to avoid showing the same line twice in a row.
   */
  function pickRandomQuote(options = {}) {
    const kind = options.kind && options.kind !== "all" ? options.kind : null;
    const excludeId = options.excludeId || null;
    const random =
      typeof options.random === "function" ? options.random : Math.random;
    let pool = kind ? QUOTES.filter((quote) => quote.kind === kind) : QUOTES;
    if (!pool.length) pool = QUOTES;
    if (excludeId && pool.length > 1) {
      const withoutPrevious = pool.filter((quote) => quote.id !== excludeId);
      if (withoutPrevious.length) pool = withoutPrevious;
    }
    if (!pool.length) return null;
    const value = Number(random());
    const safeValue = Number.isFinite(value) ? value : 0;
    const index = Math.min(
      pool.length - 1,
      Math.max(0, Math.floor(safeValue * pool.length))
    );
    return pool[index];
  }

  function formatQuoteSource(quote) {
    if (!quote || !quote.source) return "";
    const who = [quote.dynasty, quote.author].filter(Boolean).join(" · ");
    if (!who) return "《" + quote.source + "》";
    return who + (quote.author ? "《" : " · 《") + quote.source + "》";
  }

  function createExportPayload(settings, now) {
    return {
      app: "mirage-startpage",
      kind: "settings",
      exportedAt: (now instanceof Date ? now : new Date()).toISOString(),
      settings: normalizeSettings(settings)
    };
  }

  function parseImportPayload(input) {
    let raw = input;
    if (typeof input === "string") {
      if (!input.trim()) return { ok: false, error: "文件是空的" };
      if (input.length > 256 * 1024) {
        return { ok: false, error: "设置文件过大" };
      }
      try {
        raw = JSON.parse(input);
      } catch {
        return { ok: false, error: "不是有效的 JSON 文件" };
      }
    }
    if (!isPlainObject(raw)) {
      return { ok: false, error: "设置文件格式不正确" };
    }

    let candidate = null;
    if (
      raw.app === "mirage-startpage" &&
      raw.kind === "settings" &&
      isPlainObject(raw.settings)
    ) {
      candidate = raw.settings;
    } else if (
      raw.app === undefined &&
      raw.kind === undefined &&
      ["engine", "scene", "shortcuts", "glassBlur", "showClock"].some((key) =>
        hasOwn(raw, key)
      )
    ) {
      candidate = raw;
    }

    if (!candidate) {
      return { ok: false, error: "这似乎不是雾屿导出的设置文件" };
    }
    return { ok: true, settings: normalizeSettings(candidate) };
  }

  /* ------------------------------------------------------------------ */
  /* Chinese lunar calendar and solar terms (offline, dependency-free)   */
  /* ------------------------------------------------------------------ */

  const LUNAR_MONTH_NAMES = [
    "正月", "二月", "三月", "四月", "五月", "六月",
    "七月", "八月", "九月", "十月", "冬月", "腊月"
  ];
  const LUNAR_DAY_NAMES = [
    "初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十",
    "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
    "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十"
  ];
  const SOLAR_TERMS = [
    "小寒", "大寒", "立春", "雨水", "惊蛰", "春分", "清明", "谷雨",
    "立夏", "小满", "芒种", "夏至", "小暑", "大暑", "立秋", "处暑",
    "白露", "秋分", "寒露", "霜降", "立冬", "小雪", "大雪", "冬至"
  ];

  // Solar terms from the Shou Xing formula (days into the term's month):
  //   floor(Y * 0.2422 + C) - floor(Y / L)
  // where Y is the year's last two digits. Index 0-23 follows SOLAR_TERMS
  // (小寒, 大寒, 立春 … 冬至) with SOLAR_TERM_MONTH giving each term's month.
  const SOLAR_TERM_TABLE = [
    6.11, 20.84, 3.87, 18.74, 5.63, 20.646, 4.81, 20.1,
    5.52, 21.04, 5.678, 21.37, 7.108, 22.83, 7.5, 23.13,
    7.646, 23.042, 8.318, 23.438, 7.438, 22.36, 7.18, 21.94
  ];
  // Leap-year cycles for the same order of terms.
  const SOLAR_TERM_CYCLE = 4;
  // Month (1-12) each term belongs to, in table order.
  const SOLAR_TERM_MONTH = [
    1, 1, 2, 2, 3, 3, 4, 4,
    5, 5, 6, 6, 7, 7, 8, 8,
    9, 9, 10, 10, 11, 11, 12, 12
  ];
  // Known per-year corrections from the published table ("year-index": delta).
  const SOLAR_TERM_CORRECTIONS = Object.freeze({
    "2026-1": -1,
    "2026-2": -1,
    "2026-4": -1,
    "2026-7": -1,
    "2026-10": -1,
    "2026-13": -1,
    "2026-16": -1,
    "2026-19": -1,
    "2026-22": -1,
    "2082-15": 1,
    "2084-16": 1,
    "2089-19": -1
  });
  // Each entry is one lunar year (正月初一 → next 正月初一) of the table below:
  // bits 4..15 mark 30-day months, bit 16 marks a 30-day leap month and the
  // low 4 bits hold the leap month number (0 = no leap month).
  const LUNAR_INFO = [
    0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
    0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
    0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
    0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
    0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
    0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0,
    0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
    0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6,
    0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
    0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x055c0, 0x0ab60, 0x096d5, 0x092e0,
    0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
    0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
    0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
    0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
    0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
    0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0,
    0x092e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
    0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
    0x0b273, 0x16ab0, 0x07337, 0x16aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
    0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f250,
    0x0d520,
  ];
  const LUNAR_BASE_YEAR = 1900;
  const LUNAR_LAST_YEAR = LUNAR_BASE_YEAR + LUNAR_INFO.length - 1;
  // Lunar New Year (正月初一) dates for LUNAR_INFO entries; the trailing 2101
  // entry only serves to compute the length of the last table year.
  const LUNAR_NEW_YEAR = [
    "1900-01-31", "1901-02-19", "1902-02-08", "1903-01-29", "1904-02-16", "1905-02-04",
    "1906-01-25", "1907-02-13", "1908-02-02", "1909-01-22", "1910-02-10", "1911-01-30",
    "1912-02-18", "1913-02-06", "1914-01-26", "1915-02-14", "1916-02-03", "1917-01-23",
    "1918-02-11", "1919-02-01", "1920-02-20", "1921-02-08", "1922-01-28", "1923-02-16",
    "1924-02-05", "1925-01-24", "1926-02-13", "1927-02-02", "1928-01-23", "1929-02-10",
    "1930-01-30", "1931-02-17", "1932-02-06", "1933-01-26", "1934-02-14", "1935-02-04",
    "1936-01-24", "1937-02-11", "1938-01-31", "1939-02-19", "1940-02-08", "1941-01-27",
    "1942-02-15", "1943-02-05", "1944-01-25", "1945-02-13", "1946-02-02", "1947-01-22",
    "1948-02-10", "1949-01-29", "1950-02-17", "1951-02-06", "1952-01-27", "1953-02-14",
    "1954-02-03", "1955-01-24", "1956-02-12", "1957-01-31", "1958-02-18", "1959-02-08",
    "1960-01-28", "1961-02-15", "1962-02-05", "1963-01-25", "1964-02-13", "1965-02-02",
    "1966-01-21", "1967-02-09", "1968-01-30", "1969-02-17", "1970-02-06", "1971-01-27",
    "1972-02-15", "1973-02-03", "1974-01-23", "1975-02-11", "1976-01-31", "1977-02-18",
    "1978-02-07", "1979-01-28", "1980-02-16", "1981-02-05", "1982-01-25", "1983-02-13",
    "1984-02-02", "1985-02-20", "1986-02-09", "1987-01-29", "1988-02-17", "1989-02-06",
    "1990-01-27", "1991-02-15", "1992-02-04", "1993-01-23", "1994-02-10", "1995-01-31",
    "1996-02-19", "1997-02-07", "1998-01-28", "1999-02-16", "2000-02-05", "2001-01-24",
    "2002-02-12", "2003-02-01", "2004-01-22", "2005-02-09", "2006-01-29", "2007-02-18",
    "2008-02-07", "2009-01-26", "2010-02-14", "2011-02-03", "2012-01-23", "2013-02-10",
    "2014-01-31", "2015-02-19", "2016-02-08", "2017-01-28", "2018-02-16", "2019-02-05",
    "2020-01-25", "2021-02-12", "2022-02-01", "2023-01-22", "2024-02-10", "2025-01-29",
    "2026-02-17", "2027-02-06", "2028-01-26", "2029-02-13", "2030-02-03", "2031-01-23",
    "2032-02-11", "2033-01-31", "2034-02-19", "2035-02-08", "2036-01-28", "2037-02-15",
    "2038-02-04", "2039-01-24", "2040-02-12", "2041-02-01", "2042-01-22", "2043-02-10",
    "2044-01-30", "2045-02-17", "2046-02-06", "2047-01-26", "2048-02-14", "2049-02-02",
    "2050-01-23", "2051-02-11", "2052-02-01", "2053-02-19", "2054-02-08", "2055-01-28",
    "2056-02-15", "2057-02-04", "2058-01-24", "2059-02-12", "2060-02-02", "2061-01-21",
    "2062-02-09", "2063-01-29", "2064-02-17", "2065-02-05", "2066-01-26", "2067-02-14",
    "2068-02-03", "2069-01-23", "2070-02-11", "2071-01-31", "2072-02-19", "2073-02-07",
    "2074-01-27", "2075-02-15", "2076-02-05", "2077-01-24", "2078-02-12", "2079-01-22",
    "2080-02-12", "2081-02-01", "2082-01-19", "2083-02-17", "2084-02-06", "2085-01-26",
    "2086-02-14", "2087-02-03", "2088-01-24", "2089-02-10", "2090-01-30", "2091-02-18",
    "2092-02-07", "2093-01-27", "2094-02-15", "2095-02-05", "2096-01-25", "2097-02-12",
    "2098-02-01", "2099-01-21", "2100-02-09", "2101-01-29"
  ];

  const LUNAR_NEW_YEAR_DAY = LUNAR_NEW_YEAR.map((iso) => {
    const [y, m, d] = iso.split("-").map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  });

  const LUNAR_YEAR_DAYS = LUNAR_INFO.map((info) => {
    let sum = 348;
    for (let bit = 0x8000; bit > 0x8; bit >>= 1) {
      if (info & bit) sum += 1;
    }
    return sum + (info & 0xf ? (info & 0x10000 ? 30 : 29) : 0);
  });

  function utcDayNumber(year, month, day) {
    return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
  }

  /**
   * Converts a local-time Gregorian date into the lunar calendar.
   * Returns null outside of the supported range (1901-2100) instead of
   * guessing an answer.
   */
  function toLunar(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
    const year = date.getFullYear();
    const monthNum = date.getMonth() + 1;
    const dayNum = date.getDate();
    if (year < LUNAR_BASE_YEAR + 1 || year > LUNAR_LAST_YEAR - 1) return null;
    const today = utcDayNumber(year, monthNum, dayNum);
    const newYearIndex = year - LUNAR_BASE_YEAR;
    let lunarYear = year;
    let offset = today - LUNAR_NEW_YEAR_DAY[newYearIndex];
    if (offset < 0) {
      lunarYear = year - 1;
      offset = today - LUNAR_NEW_YEAR_DAY[newYearIndex - 1];
    }
    if (lunarYear < LUNAR_BASE_YEAR || lunarYear > LUNAR_LAST_YEAR) return null;
    const info = LUNAR_INFO[lunarYear - LUNAR_BASE_YEAR];
    const leapMonth = info & 0xf;
    let cursor = 0;
    let lunarMonth = 1;
    let isLeap = false;
    let dayOfMonth = 0;
    while (lunarMonth <= 12) {
      const days = info & (0x10000 >> lunarMonth) ? 30 : 29;
      if (offset < cursor + days) {
        dayOfMonth = offset - cursor + 1;
        break;
      }
      cursor += days;
      if (leapMonth === lunarMonth) {
        const leapDays = info & 0x10000 ? 30 : 29;
        if (offset < cursor + leapDays) {
          isLeap = true;
          dayOfMonth = offset - cursor + 1;
          break;
        }
        cursor += leapDays;
      }
      lunarMonth += 1;
    }
    if (!dayOfMonth) return null;
    const monthName = (isLeap ? "闰" : "") + LUNAR_MONTH_NAMES[lunarMonth - 1];
    const dayName = LUNAR_DAY_NAMES[dayOfMonth - 1] || String(dayOfMonth);
    return {
      year: lunarYear,
      month: lunarMonth,
      day: dayOfMonth,
      isLeap,
      monthName,
      dayName,
      text: monthName + dayName
    };
  }

  /**
   * Compact label shown under the clock, e.g. "正月初一 · 春节" or
   * "腊月初八 · 大寒". Returns "" outside of the supported range.
   */
  function getLunarLabel(date) {
    const lunar = toLunar(date);
    if (!lunar) return "";
    const term = getSolarTerm(date);
    if (term) return lunar.monthName + lunar.dayName + " · " + term;
    let festival = "";
    if (!lunar.isLeap) {
      if (lunar.month === 1 && lunar.day === 1) festival = "春节";
      else if (lunar.month === 1 && lunar.day === 15) festival = "元宵节";
      else if (lunar.month === 5 && lunar.day === 5) festival = "端午";
      else if (lunar.month === 7 && lunar.day === 7) festival = "七夕";
      else if (lunar.month === 8 && lunar.day === 15) festival = "中秋";
      else if (lunar.month === 9 && lunar.day === 9) festival = "重阳";
      else if (lunar.month === 12 && lunar.day === 8) festival = "腊八";
    }
    return lunar.monthName + lunar.dayName + (festival ? " · " + festival : "");
  }

  /**
   * Returns the solar term (节气) that falls on the given date, or "" when the
   * date is not a term day. Accurate for 1901-2100; outside that range the
   * caller gets an empty string rather than a guess.
   */
  function getSolarTerm(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
    const year = date.getFullYear();
    if (year < 1901 || year > 2100) return "";
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const yy = year % 100;
    for (let index = 0; index < SOLAR_TERMS.length; index += 1) {
      if (SOLAR_TERM_MONTH[index] !== month) continue;
      const correction = SOLAR_TERM_CORRECTIONS[year + "-" + index] || 0;
      const termDay =
        Math.floor(yy * 0.2422 + SOLAR_TERM_TABLE[index]) -
        Math.floor(yy / SOLAR_TERM_CYCLE) +
        correction;
      if (termDay === day) return SOLAR_TERMS[index];
    }
    return "";
  }

  return {
    ENGINES,
    SCENES,
    QUOTES,
    QUOTE_KINDS,
    SHORTCUT_HELP,
    VIDEO_TYPES,
    SETTINGS_VERSION,
    LIMITS,
    DEFAULT_SETTINGS,
    DEFAULT_SHORTCUTS,
    DEFAULT_SCENE_VEIL,
    cloneDefaults,
    makeId,
    normalizeUrl,
    normalizeShortcut,
    normalizeSettings,
    titleFromUrl,
    validateVideoFile,
    getSceneType,
    getSceneGroup,
    getSceneVideo,
    hasSceneVideo,
    isSubjectScene,
    getSceneCycle,
    getNextScene,
    toggleFavoriteScene,
    navigationTarget,
    parseSearchPrefix,
    resolveQuery,
    getClockParts,
    getGreeting,
    getDateLabel,
    getSolarTerm,
    toLunar,
    getLunarLabel,
    pickRandomQuote,
    formatQuoteSource,
    createExportPayload,
    parseImportPayload
  };
});
