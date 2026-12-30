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
      url: "https://www.bing.com/search?q="
    },
    google: {
      name: "Google",
      badge: "G",
      tint: "#ffd27d",
      icon: "assets/engines/google.svg",
      url: "https://www.google.com/search?q="
    },
    baidu: {
      name: "百度",
      badge: "百",
      tint: "#93b8ff",
      icon: "assets/engines/baidu.svg",
      url: "https://www.baidu.com/s?wd="
    },
    duckduckgo: {
      name: "DuckDuckGo",
      badge: "D",
      tint: "#ffad7a",
      icon: "assets/engines/duckduckgo.svg",
      url: "https://duckduckgo.com/?q="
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
    }
  });

  const DEFAULT_SHORTCUTS = Object.freeze([
    { id: "github", title: "GitHub", url: "https://github.com/" },
    { id: "mdn", title: "MDN", url: "https://developer.mozilla.org/zh-CN/" },
    { id: "zhihu", title: "知乎", url: "https://www.zhihu.com/" },
    { id: "bilibili", title: "哔哩哔哩", url: "https://www.bilibili.com/" }
  ]);

  const LIMITS = Object.freeze({
    maxShortcuts: 12,
    maxTitleLength: 28,
    maxUrlLength: 2048,
    minBlur: 8,
    maxBlur: 40,
    minDim: 0,
    maxDim: 60,
    maxWallpaperBytes: 12 * 1024 * 1024
  });

  const SETTINGS_VERSION = 3;

  const DEFAULT_SETTINGS = Object.freeze({
    version: SETTINGS_VERSION,
    engine: "bing",
    scene: "winter",
    backgroundMode: "scene",
    showClock: true,
    use24Hour: true,
    showShortcuts: true,
    showQuote: true,
    glassBlur: 26,
    sceneDim: 22,
    motion: true,
    searchSuggestions: true,
    shortcuts: DEFAULT_SHORTCUTS
  });

  const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

  function isPlainObject(value) {
    return Object.prototype.toString.call(value) === "[object Object]";
  }

  function cloneDefaults() {
    return {
      ...DEFAULT_SETTINGS,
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
      "showShortcuts",
      "showQuote",
      "motion",
      "searchSuggestions"
    ]) {
      if (typeof raw[key] === "boolean") settings[key] = raw[key];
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
    if (scene.image) return "photo";
    return "gradient";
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

  function resolveQuery(rawQuery, engineKey) {
    const raw = typeof rawQuery === "string" ? rawQuery.trim() : "";
    if (!raw) return null;
    const engine = hasOwn(ENGINES, engineKey) ? ENGINES[engineKey] : ENGINES.bing;
    const target = navigationTarget(raw);
    if (target) return target;
    return engine.url + encodeURIComponent(raw);
  }

  function getClockParts(date, use24Hour) {
    const hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    if (use24Hour) {
      return {
        main: String(hours).padStart(2, "0") + ":" + minutes,
        period: ""
      };
    }
    return {
      main: (hours % 12 || 12) + ":" + minutes,
      period: hours < 12 ? "上午" : "下午"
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

  return {
    ENGINES,
    SCENES,
    QUOTES,
    QUOTE_KINDS,
    SETTINGS_VERSION,
    LIMITS,
    DEFAULT_SETTINGS,
    DEFAULT_SHORTCUTS,
    cloneDefaults,
    makeId,
    normalizeUrl,
    normalizeShortcut,
    normalizeSettings,
    titleFromUrl,
    getSceneType,
    navigationTarget,
    resolveQuery,
    getClockParts,
    getGreeting,
    getDateLabel,
    pickRandomQuote,
    formatQuoteSource,
    createExportPayload,
    parseImportPayload
  };
});
