(() => {
  "use strict";

  const core = globalThis.MirageCore;
  if (!core) {
    console.error("Mirage: core.js 未能加载");
    return;
  }
  const suggest = globalThis.MirageSuggest;
  if (!suggest) {
    console.error("Mirage: suggest.js 未能加载");
    return;
  }
  const animeApi = globalThis.MirageAnimeFx;

  const { ENGINES, SCENES, LIMITS } = core;
  const SYNC_KEY = "mirage.settings.v1";
  const HISTORY_KEY = "mirage.searchHistory.v1";
  const MEDIA_DB = "mirage-media";
  const MEDIA_STORE = "media";
  const WALLPAPER_ID = "wallpaper";
  const WALLPAPER_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif"
  ]);
  const VIDEO_WALLPAPER_ID = "wallpaper-video";
  const VIDEO_WALLPAPER_TYPES = new Set(["video/mp4", "video/webm"]);
  const HISTORY_MENU_LIMIT = 12;
  const SITE_ICON_FILES = Object.freeze({
    "github.com": "assets/sites/github.svg",
    "developer.mozilla.org": "assets/sites/mdn.svg",
    "zhihu.com": "assets/sites/zhihu.svg",
    "bilibili.com": "assets/sites/bilibili.svg"
  });
  const SVG_NS = "http://www.w3.org/2000/svg";
  const chromeApi = globalThis.chrome;
  const syncArea =
    chromeApi && chromeApi.storage && chromeApi.storage.sync
      ? chromeApi.storage.sync
      : null;
  const localArea =
    chromeApi && chromeApi.storage && chromeApi.storage.local
      ? chromeApi.storage.local
      : null;

  const $ = (id) => document.getElementById(id);
  const els = {
    wallpaperImage: $("wallpaper-image"),
    wallpaperVideo: $("wallpaper-video"),
    sceneLayer: document.querySelector(".scene"),
    previousScene: $("scene-previous"),
    sceneCurrent: $("scene-current"),
    sceneFilters: $("scene-filters"),
    sceneEmpty: $("scene-empty"),
    animeCanvas: $("anime-canvas"),
    openSettings: $("open-settings"),
    sceneSwitch: $("scene-switch"),
    sceneSwitchLabel: $("scene-switch-label"),
    clockBlock: $("clock-block"),
    daypartUse: $("daypart-use"),
    greeting: $("greeting"),
    dateLabel: $("date-label"),
    clock: $("clock"),
    clockPeriod: $("clock-period"),
    clockMain: $("clock-main"),
    clockHours: $("clock-hours"),
    clockMinutes: $("clock-minutes"),
    searchForm: $("search-form"),
    engineButton: $("engine-button"),
    engineLogo: $("engine-logo"),
    engineName: $("engine-name"),
    engineMenu: $("engine-menu"),
    searchSuggestions: $("search-suggestions"),
    query: $("query"),
    shortcutsSection: $("shortcuts-section"),
    shortcuts: $("shortcuts"),
    lunarLabel: $("lunar-label"),
    prefixHint: $("prefix-hint"),
    notesBlock: $("notes-block"),
    notesList: $("notes-list"),
    notesForm: $("notes-form"),
    notesInput: $("notes-input"),
    notesClearDone: $("notes-clear-done"),
    quoteBlock: $("quote-block"),
    quoteText: $("quote-text"),
    quoteKind: $("quote-kind"),
    quoteSource: $("quote-source"),
    quoteRefresh: $("quote-refresh"),
    shortcutDialog: $("shortcut-dialog"),
    shortcutForm: $("shortcut-form"),
    shortcutDialogTitle: $("shortcut-dialog-title"),
    closeShortcutDialog: $("close-shortcut-dialog"),
    shortcutUrl: $("shortcut-url"),
    shortcutTitle: $("shortcut-title"),
    shortcutError: $("shortcut-error"),
    shortcutCancel: $("shortcut-cancel"),
    shortcutSave: $("shortcut-save"),
    settingsDialog: $("settings-dialog"),
    closeSettings: $("close-settings"),
    sceneOptions: $("scene-options"),
    wallpaperThumb: $("wallpaper-thumb"),
    wallpaperActive: $("wallpaper-active"),
    wallpaperMeta: $("wallpaper-meta"),
    wallpaperUse: $("wallpaper-use"),
    wallpaperUpload: $("wallpaper-upload"),
    wallpaperUploadLabel: $("wallpaper-upload-label"),
    wallpaperRemove: $("wallpaper-remove"),
    wallpaperInput: $("wallpaper-input"),
    glassBlur: $("glass-blur"),
    glassBlurValue: $("glass-blur-value"),
    sceneDim: $("scene-dim"),
    sceneDimValue: $("scene-dim-value"),
    toggleMotion: $("toggle-motion"),
    toggleSmooth: $("toggle-smooth"),
    toggleSuggestions: $("toggle-suggestions"),
    togglePrefixes: $("toggle-prefixes"),
    toggleLunar: $("toggle-lunar"),
    toggleNotes: $("toggle-notes"),
    toggleRotate: $("toggle-rotate"),
    rotateInterval: $("rotate-interval"),
    toggleShortcutKeys: $("toggle-shortcut-keys"),
    engineOptions: $("engine-options"),
    toggleClock: $("toggle-clock"),
    toggle24h: $("toggle-24h"),
    toggleShortcuts: $("toggle-shortcuts"),
    toggleQuote: $("toggle-quote"),
    clearSearchHistory: $("clear-search-history"),
    exportSettings: $("export-settings"),
    importSettings: $("import-settings"),
    resetSettings: $("reset-settings"),
    resetLabel: $("reset-label"),
    importInput: $("import-input"),
    toast: $("toast"),
    toastMessage: $("toast-message"),
    toastAction: $("toast-action"),
    clockSeconds: $("clock-seconds"),
    sceneVeil: $("scene-veil"),
    sceneVeilValue: $("scene-veil-value"),
    toggleSeconds: $("toggle-seconds"),
    favoritesCount: $("favorites-count"),
    toggleRotateFavorites: $("toggle-rotate-favorites"),
    historyBlock: $("history-block"),
    historyList: $("history-list"),
    openHelp: $("open-help"),
    openHelpFromSettings: $("open-help-from-settings"),
    helpDialog: $("help-dialog"),
    closeHelpDialog: $("close-help-dialog"),
    helpContent: $("help-content"),
    customVideoThumb: $("custom-video-thumb"),
    customVideoActive: $("custom-video-active"),
    customVideoMeta: $("custom-video-meta"),
    customVideoUse: $("custom-video-use"),
    customVideoUpload: $("custom-video-upload"),
    customVideoUploadLabel: $("custom-video-upload-label"),
    customVideoRemove: $("custom-video-remove"),
    customVideoInput: $("custom-video-input")
  };

  let settings = core.normalizeSettings(null);
  let editingShortcutId = null;
  let engineMenuOpen = false;
  let mainClockTimer = null;
  let currentQuoteId = "";
  let quoteSwapTimer = null;
  let saveTimer = null;
  let writeChain = Promise.resolve(true);
  const ownWriteSnapshots = new Set();
  let resetConfirmTimer = null;
  let animeFx = null;
  let animeFxApi = null;
  let shownScene = "";
  let sceneFade = null;
  let fadeRequest = 0;
  let galleryFilter = "all";
  let activePreview = null;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let searchHistory = [];
  let suggestions = [];
  let suggestionsOpen = false;
  let activeSuggestionIndex = -1;
  let queryComposing = false;
  let notes = [];
  let rotateTimer = null;
  let rotateAnchor = 0;
  let lastLunarText = "";
  const NOTES_KEY = "mirage.notes.v1";
  let prefetchedPhoto = null;

  let toastTimer = null;
  let toastHideTimer = null;
  let toastActionHandler = null;
  let toastSequence = 0;

  let wallpapers = {
    record: null,
    objectUrl: ""
  };
  let customVideo = {
    record: null,
    objectUrl: ""
  };
  let helpDialogOpener = null;
  let mediaDbPromise = null;
  // Settings sync across devices, but media is shared only by tabs on this device.
  const mediaChanges = new BroadcastChannel(MEDIA_DB);
  /* ------------------------------------------------------------------ */
  /* Small DOM helpers                                                   */
  /* ------------------------------------------------------------------ */

  function makeEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function makeIcon(name) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "icon");
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(SVG_NS, "use");
    use.setAttribute("href", "#i-" + name);
    svg.append(use);
    return svg;
  }

  function firstChar(text) {
    const chars = Array.from(String(text).trim());
    return (chars[0] || "↗").toUpperCase();
  }

  function hueFor(text) {
    let hash = 0;
    for (const char of String(text)) {
      hash = (hash * 31 + (char.codePointAt(0) || 0)) >>> 0;
    }
    return hash % 360;
  }

  function extensionAssetUrl(relativePath) {
    try {
      if (chromeApi && chromeApi.runtime && chromeApi.runtime.getURL) {
        return chromeApi.runtime.getURL(relativePath);
      }
    } catch (error) {
      console.warn("Mirage: 无法解析扩展资源地址", error);
    }
    return relativePath;
  }

  function siteIconForUrl(url) {
    try {
      const host = new URL(url).hostname.replace(/^www\./i, "").toLowerCase();
      return SITE_ICON_FILES[host] || "";
    } catch {
      return "";
    }
  }

  function isEditableTarget(target) {
    if (!(target instanceof Element)) return false;
    if (target.isContentEditable) return true;
    return Boolean(target.closest("input, textarea, select, [contenteditable='true']"));
  }

  /* ------------------------------------------------------------------ */
  /* Storage                                                             */
  /* ------------------------------------------------------------------ */

  const SYNC_CACHE_KEY = "mirage.settings.cache.v1";

  function readSyncCache() {
    try {
      const raw = localStorage.getItem(SYNC_CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function writeSyncCache(value) {
    try {
      localStorage.setItem(SYNC_CACHE_KEY, JSON.stringify(value));
    } catch {
      // Cache is best-effort; ignore quota errors.
    }
  }

  async function readStored() {
    if (syncArea) {
      try {
        const result = await syncArea.get(SYNC_KEY);
        if (result && Object.prototype.hasOwnProperty.call(result, SYNC_KEY)) {
          return result[SYNC_KEY];
        }
        return null;
      } catch (error) {
        console.warn("Mirage: 读取同步设置失败，尝试本地缓存", error);
      }
    }
    try {
      const raw = localStorage.getItem(SYNC_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async function writeStored(value) {
    writeSyncCache(value);
    if (syncArea) {
      await syncArea.set({ [SYNC_KEY]: value });
      return;
    }
    localStorage.setItem(SYNC_KEY, JSON.stringify(value));
  }

  /* ------------------------------------------------------------------ */
  /* Local-only search history                                           */
  /* ------------------------------------------------------------------ */

  async function readSearchHistory() {
    if (localArea) {
      try {
        const result = await localArea.get(HISTORY_KEY);
        return suggest.normalizeHistory(result ? result[HISTORY_KEY] : []);
      } catch (error) {
        console.warn("Mirage: 读取最近搜索失败，尝试本地缓存", error);
      }
    }
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return suggest.normalizeHistory(raw ? JSON.parse(raw) : []);
    } catch {
      return [];
    }
  }

  async function saveSearchHistory() {
    if (localArea) {
      await localArea.set({ [HISTORY_KEY]: searchHistory });
      return;
    }
    localStorage.setItem(HISTORY_KEY, JSON.stringify(searchHistory));
  }

  async function rememberSearch(rawQuery) {
    const text = suggest.normalizeText(rawQuery);
    if (!text) return;
    searchHistory = suggest.rememberQuery(searchHistory, text);
    updateHistoryClearButton();
    renderHistoryList();
    try {
      await saveSearchHistory();
    } catch (error) {
      console.warn("Mirage: 保存最近搜索失败", error);
    }
  }

  function updateHistoryClearButton() {
    if (!els.clearSearchHistory) return;
    const hasHistory = searchHistory.length > 0;
    els.clearSearchHistory.hidden = !hasHistory;
    if (els.historyBlock) els.historyBlock.hidden = !hasHistory;
  }

  /** Renders the local history list inside Settings → 搜索联想. */
  function renderHistoryList() {
    if (!els.historyList) return;
    const fragment = document.createDocumentFragment();
    searchHistory.forEach((text) => {
      const item = makeEl("li", "history-item");
      const label = makeEl("span", "history-item-text", text);
      label.title = text;
      const action = makeEl("button", "history-item-delete");
      action.type = "button";
      action.setAttribute("aria-label", "删除最近搜索：" + text);
      action.title = "删除这条";
      action.append(makeIcon("close"));
      action.addEventListener("click", () => {
        void removeHistoryEntry(text);
      });
      item.append(label, action);
      fragment.append(item);
    });
    els.historyList.replaceChildren(fragment);
  }

  async function removeHistoryEntry(text) {
    const next = suggest.removeQuery(searchHistory, text);
    if (next.length === searchHistory.length) return;
    searchHistory = next;
    updateHistoryClearButton();
    renderHistoryList();
    try {
      await saveSearchHistory();
    } catch (error) {
      console.warn("Mirage: 删除最近搜索失败", error);
      await loadSearchHistory();
      refreshSuggestions();
      showToast("删除失败，请稍后重试");
      return;
    }
    refreshSuggestions();
    showToast("已删除「" + text + "」");
  }

  async function clearHistory() {
    searchHistory = suggest.clearHistory();
    updateHistoryClearButton();
    renderHistoryList();
    try {
      await saveSearchHistory();
    } catch (error) {
      console.warn("Mirage: 清除最近搜索失败", error);
      await loadSearchHistory();
      showToast("清除失败，请稍后重试");
      return;
    }
    refreshSuggestions();
    showToast("已清空最近搜索");
  }

  async function loadSearchHistory() {
    searchHistory = await readSearchHistory();
    updateHistoryClearButton();
    renderHistoryList();
  }

  /* ------------------------------------------------------------------ */
  /* Local-only notes (待办 / 便签)                                      */
  /* ------------------------------------------------------------------ */

  function normalizeNotes(raw) {
    const list = [];
    const seen = new Set();
    for (const item of Array.isArray(raw) ? raw : []) {
      if (!item || typeof item.text !== "string") continue;
      const text = item.text.replace(/\s+/g, " ").trim().slice(0, LIMITS.maxNoteLength);
      if (!text) continue;
      let id = typeof item.id === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(item.id) ? item.id : "";
      if (!id || seen.has(id)) id = core.makeId();
      seen.add(id);
      list.push({ id, text, done: Boolean(item.done) });
      if (list.length >= LIMITS.maxNotes) break;
    }
    return list;
  }

  async function readNotes() {
    if (localArea) {
      try {
        const result = await localArea.get(NOTES_KEY);
        return normalizeNotes(result ? result[NOTES_KEY] : []);
      } catch (error) {
        console.warn("Mirage: 读取便签失败，尝试本地缓存", error);
      }
    }
    try {
      const raw = localStorage.getItem(NOTES_KEY);
      return normalizeNotes(raw ? JSON.parse(raw) : []);
    } catch {
      return [];
    }
  }

  async function saveNotes() {
    if (localArea) {
      await localArea.set({ [NOTES_KEY]: notes });
      return;
    }
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  }

  async function persistNotes() {
    try {
      await saveNotes();
    } catch (error) {
      console.warn("Mirage: 保存便签失败", error);
      showToast("便签保存失败，请稍后重试");
    }
  }

  function renderNotes() {
    const list = notes;
    const fragment = document.createDocumentFragment();
    if (!list.length) {
      const empty = makeEl("li", "notes-empty", "还没有便签，写下今天想做的事吧");
      fragment.append(empty);
    } else {
      list.forEach((note) => {
        const item = makeEl("li", "note-item" + (note.done ? " is-done" : ""));
        item.dataset.id = note.id;
        const toggle = makeEl("button", "note-toggle");
        toggle.type = "button";
        toggle.setAttribute("role", "checkbox");
        toggle.setAttribute("aria-checked", note.done ? "true" : "false");
        toggle.setAttribute("aria-label", (note.done ? "标记为未完成：" : "标记为完成：") + note.text);
        toggle.append(makeIcon("check"));
        const text = makeEl("span", "note-text", note.text);
        const remove = makeEl("button", "note-remove");
        remove.type = "button";
        remove.setAttribute("aria-label", "删除便签：" + note.text);
        remove.title = "删除";
        remove.append(makeIcon("close"));
        item.append(toggle, text, remove);
        fragment.append(item);
      });
    }
    els.notesList.replaceChildren(fragment);
    if (els.notesBlock) els.notesBlock.hidden = !settings.showNotes;
    if (els.notesClearDone) {
      els.notesClearDone.hidden = !notes.some((note) => note.done);
    }
  }

  function addNote(rawText) {
    const text = String(rawText || "").replace(/\s+/g, " ").trim();
    if (!text) return false;
    if (notes.length >= LIMITS.maxNotes) {
      showToast("便签最多保存 " + LIMITS.maxNotes + " 条");
      return false;
    }
    const clipped = Array.from(text).slice(0, LIMITS.maxNoteLength).join("");
    notes.push({ id: core.makeId(), text: clipped, done: false });
    renderNotes();
    void persistNotes();
    return true;
  }

  function toggleNote(id) {
    const note = notes.find((item) => item.id === id);
    if (!note) return;
    note.done = !note.done;
    renderNotes();
    void persistNotes();
  }

  function removeNote(id) {
    const index = notes.findIndex((item) => item.id === id);
    if (index < 0) return;
    notes.splice(index, 1);
    renderNotes();
    void persistNotes();
  }

  function clearDoneNotes() {
    const before = notes.length;
    notes = notes.filter((note) => !note.done);
    if (notes.length === before) return;
    renderNotes();
    void persistNotes();
    showToast("已清除完成的便签");
  }

  /* ------------------------------------------------------------------ */
  /* Local-only notes (待办 / 便签)                                      */
  /* ------------------------------------------------------------------ */

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      void persistNow();
    }, 280);
  }

  /**
   * Writes the current snapshot through a promise chain so that a slower,
   * older write can never land after a newer one.
   */
  function persistNow() {
    clearTimeout(saveTimer);
    saveTimer = null;
    const snapshot = JSON.stringify(settings);
    const run = async () => {
      ownWriteSnapshots.add(snapshot);
      try {
        await writeStored(JSON.parse(snapshot));
        return true;
      } catch (error) {
        console.warn("Mirage: 保存设置失败", error);
        showToast("保存失败，请检查浏览器的存储权限");
        return false;
      } finally {
        ownWriteSnapshots.delete(snapshot);
      }
    };
    writeChain = writeChain.then(run, run);
    return writeChain;
  }

  function subscribeStorage() {
    mediaChanges.onmessage = async ({ data: id }) => {
      if (id === VIDEO_WALLPAPER_ID) await loadCustomVideoRecord();
      else if (id === WALLPAPER_ID) await loadWallpaperRecord();
      else return;
      applyState();
    };
    if (
      !chromeApi ||
      !chromeApi.storage ||
      !chromeApi.storage.onChanged ||
      typeof chromeApi.storage.onChanged.addListener !== "function"
    ) {
      return;
    }
    chromeApi.storage.onChanged.addListener((changes, areaName) => {
      // A second new tab must not re-save a history entry deleted in this one.
      if (areaName === "local" && changes[HISTORY_KEY]) {
        const next = suggest.normalizeHistory(changes[HISTORY_KEY].newValue);
        if (JSON.stringify(next) !== JSON.stringify(searchHistory)) {
          searchHistory = next;
          updateHistoryClearButton();
          renderHistoryList();
          if (suggestionsOpen) refreshSuggestions();
        }
      }
      if (areaName === "local" && changes[NOTES_KEY]) {
        const next = normalizeNotes(changes[NOTES_KEY].newValue);
        if (JSON.stringify(next) !== JSON.stringify(notes)) {
          notes = next;
          renderNotes();
        }
      }
      if (areaName !== "sync" || !changes[SYNC_KEY]) return;
      const incoming = core.normalizeSettings(changes[SYNC_KEY].newValue);
      const serialized = JSON.stringify(incoming);
      if (
        serialized === JSON.stringify(settings) ||
        ownWriteSnapshots.has(serialized)
      ) {
        return;
      }
      // The local media notification may still be in flight. Never overwrite
      // another tab's choice just because its new record hasn't arrived yet.
      const renderShortcuts = incoming.shortcutKeys !== settings.shortcutKeys ||
        JSON.stringify(incoming.shortcuts) !== JSON.stringify(settings.shortcuts);
      settings = incoming;
      writeSyncCache(settings);
      applyState({ renderShortcuts });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Local media store (IndexedDB) for custom wallpapers                 */
  /* ------------------------------------------------------------------ */

  function openMediaDb() {
    if (!("indexedDB" in globalThis)) {
      return Promise.reject(new Error("IndexedDB 不可用"));
    }
    if (!mediaDbPromise) {
      mediaDbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(MEDIA_DB, 1);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(MEDIA_STORE)) {
            db.createObjectStore(MEDIA_STORE, { keyPath: "id" });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () =>
          reject(request.error || new Error("无法打开本地媒体库"));
        request.onblocked = () => reject(new Error("本地媒体库被占用"));
      }).catch((error) => {
        mediaDbPromise = null;
        throw error;
      });
    }
    return mediaDbPromise;
  }

  async function mediaGet(id) {
    const db = await openMediaDb();
    return new Promise((resolve, reject) => {
      const request = db
        .transaction(MEDIA_STORE, "readonly")
        .objectStore(MEDIA_STORE)
        .get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  async function mediaPut(record) {
    const db = await openMediaDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, "readwrite");
      tx.objectStore(MEDIA_STORE).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("保存图片失败"));
    });
    mediaChanges.postMessage(record.id);
  }

  async function mediaDelete(id) {
    const db = await openMediaDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, "readwrite");
      tx.objectStore(MEDIA_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("移除图片失败"));
    });
    mediaChanges.postMessage(id);
  }

  function revokeWallpaperUrl() {
    if (wallpapers.objectUrl) {
      URL.revokeObjectURL(wallpapers.objectUrl);
      wallpapers.objectUrl = "";
    }
  }

  function ensureWallpaperUrl() {
    if (!wallpapers.record || !wallpapers.record.blob) return "";
    if (!wallpapers.objectUrl) {
      wallpapers.objectUrl = URL.createObjectURL(wallpapers.record.blob);
    }
    return wallpapers.objectUrl;
  }

  function isValidWallpaperRecord(record) {
    return Boolean(
      record &&
        record.blob &&
        typeof record.blob.size === "number" &&
        record.blob.size > 0 &&
        (WALLPAPER_TYPES.has(record.blob.type) || WALLPAPER_TYPES.has(record.type))
    );
  }

  async function loadWallpaperRecord() {
    try {
      const record = await mediaGet(WALLPAPER_ID);
      revokeWallpaperUrl();
      wallpapers.record = isValidWallpaperRecord(record) ? record : null;
    } catch (error) {
      console.warn("Mirage: 读取自定义背景失败", error);
    }
  }

  function syncWallpaperCard() {
    const record = wallpapers.record;
    const hasImage = Boolean(record && record.blob);
    const active = hasImage && settings.backgroundMode === "custom";
    let url = "";
    if (hasImage) {
      try {
        url = ensureWallpaperUrl();
      } catch (error) {
        console.warn("Mirage: 无法生成自定义背景预览", error);
      }
    }

    els.wallpaperThumb.classList.toggle("has-image", Boolean(url));
    els.wallpaperThumb.classList.toggle("is-active", active);
    els.wallpaperThumb.style.backgroundImage = url ? 'url("' + url + '")' : "";
    els.wallpaperActive.hidden = !active;
    els.wallpaperRemove.hidden = !hasImage;
    els.wallpaperUse.hidden = !hasImage || active;
    els.wallpaperUploadLabel.textContent = hasImage ? "更换图片" : "上传图片";
    els.wallpaperUpload.classList.toggle("mini-primary", !hasImage);
    els.wallpaperMeta.textContent = hasImage
      ? (record.name || "自定义图片") + " · 仅保存在本机，不随设置导出"
      : "JPG、PNG、WebP、AVIF，最大 12 MB";
    els.wallpaperMeta.title = hasImage ? record.name || "" : "";
  }

  function applyWallpaperDisplay() {
    const hasRecord = Boolean(wallpapers.record && wallpapers.record.blob);
    const wanted = hasRecord && settings.backgroundMode === "custom";
    document.body.classList.toggle("has-custom", wanted);

    if (wanted) {
      const url = ensureWallpaperUrl();
      if (url && els.wallpaperImage.getAttribute("src") !== url) {
        els.wallpaperImage.classList.remove("is-loaded");
        els.wallpaperImage.src = url;
      }
      if (
        els.wallpaperImage.complete &&
        els.wallpaperImage.naturalWidth > 0
      ) {
        els.wallpaperImage.classList.add("is-loaded");
      }
    } else {
      els.wallpaperImage.classList.remove("is-loaded");
    }
    syncWallpaperCard();
  }

  function decodeImage(blob) {
    const testUrl = URL.createObjectURL(blob);
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("无法解码这张图片"));
      image.src = testUrl;
    }).finally(() => {
      URL.revokeObjectURL(testUrl);
    });
  }

  async function handleWallpaperFile(file) {
    if (!file) return;
    if (!WALLPAPER_TYPES.has(file.type)) {
      showToast("请选择 JPG、PNG、WebP 或 AVIF 图片");
      return;
    }
    if (file.size > LIMITS.maxWallpaperBytes) {
      showToast("图片超过 12 MB，请压缩后再试");
      return;
    }

    els.wallpaperUpload.disabled = true;
    els.wallpaperUploadLabel.textContent = "处理中…";
    try {
      await decodeImage(file);
      const record = {
        id: WALLPAPER_ID,
        blob: file,
        name: file.name || "自定义图片",
        type: file.type,
        updatedAt: Date.now()
      };
      await mediaPut(record);
      wallpapers.record = record;
      revokeWallpaperUrl();
      settings.backgroundMode = "custom";
      applyState();
      const saved = await persistNow();
      if (saved) showToast("已更换背景");
    } catch (error) {
      console.warn("Mirage: 保存自定义背景失败", error);
      showToast("图片保存失败：本地空间可能不足，或图片已损坏");
    } finally {
      els.wallpaperUpload.disabled = false;
      syncWallpaperCard();
      els.wallpaperInput.value = "";
    }
  }

  async function useCustomWallpaper() {
    if (!wallpapers.record) {
      showToast("还没有自定义图片");
      return;
    }
    settings.backgroundMode = "custom";
    applyState();
    await persistNow();
  }

  async function removeCustomWallpaper() {
    if (!wallpapers.record) return;
    const record = wallpapers.record;
    const previousMode = settings.backgroundMode;
    try {
      await mediaDelete(WALLPAPER_ID);
    } catch (error) {
      console.warn("Mirage: 移除自定义背景失败", error);
      showToast("移除失败，请稍后重试");
      return;
    }
    wallpapers.record = null;
    revokeWallpaperUrl();
    els.wallpaperImage.removeAttribute("src");
    els.wallpaperImage.classList.remove("is-loaded");
    if (settings.backgroundMode === "custom") settings.backgroundMode = "scene";
    applyState();
    await persistNow();
    showToast("已移除自定义背景", {
      actionLabel: "撤销",
      duration: 9000,
      onAction: async () => {
        try {
          await mediaPut(record);
          wallpapers.record = record;
          settings.backgroundMode = previousMode;
          applyState();
          await persistNow();
        } catch (error) {
          console.warn("Mirage: 撤销移除背景失败", error);
          showToast("撤销失败，请重试");
        }
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Custom video background (v0.15, IndexedDB)                          */
  /* ------------------------------------------------------------------ */

  function revokeCustomVideoUrl() {
    if (customVideo.objectUrl) {
      URL.revokeObjectURL(customVideo.objectUrl);
      customVideo.objectUrl = "";
    }
  }

  function ensureCustomVideoUrl() {
    if (!customVideo.record || !customVideo.record.blob) return "";
    if (!customVideo.objectUrl) {
      customVideo.objectUrl = URL.createObjectURL(customVideo.record.blob);
    }
    return customVideo.objectUrl;
  }

  function isValidVideoRecord(record) {
    if (!record || !record.blob || typeof record.blob.size !== "number" || record.blob.size <= 0) {
      return false;
    }
    const type = record.type || record.blob.type || "";
    if (VIDEO_WALLPAPER_TYPES.has(type)) return true;
    return typeof record.name === "string" && /\.(mp4|webm)$/i.test(record.name);
  }

  async function loadCustomVideoRecord() {
    try {
      const record = await mediaGet(VIDEO_WALLPAPER_ID);
      revokeCustomVideoUrl();
      customVideo.record = isValidVideoRecord(record) ? record : null;
    } catch (error) {
      console.warn("Mirage: 读取自定义视频失败", error);
    }
  }

  function isCustomVideoActive() {
    return settings.backgroundMode === "custom-video" && Boolean(customVideo.record && customVideo.record.blob);
  }

  function syncCustomVideoCard() {
    const record = customVideo.record;
    const hasVideo = Boolean(record && record.blob);
    const active = hasVideo && settings.backgroundMode === "custom-video";
    els.customVideoThumb.classList.toggle("has-image", hasVideo);
    els.customVideoThumb.classList.toggle("is-active", active);
    els.customVideoActive.hidden = !active;
    els.customVideoRemove.hidden = !hasVideo;
    els.customVideoUse.hidden = !hasVideo || active;
    els.customVideoUploadLabel.textContent = hasVideo ? "更换视频" : "上传视频";
    els.customVideoUpload.classList.toggle("mini-primary", !hasVideo);
    if (hasVideo) {
      els.customVideoMeta.textContent =
        (record.name || "自定义视频") + " · " + formatBytes(record.blob.size) + " · 仅保存在本机";
      els.customVideoMeta.title = record.name || "";
      const url = ensureCustomVideoUrl();
      if (url) {
        if (els.customVideoThumb.querySelector("video")) {
          const preview = els.customVideoThumb.querySelector("video");
          if (preview.src !== url) preview.src = url;
        } else {
          const preview = document.createElement("video");
          preview.className = "custom-thumb-video";
          preview.muted = true;
          preview.loop = true;
          preview.playsInline = true;
          preview.preload = "metadata";
          preview.setAttribute("aria-hidden", "true");
          preview.src = url;
          els.customVideoThumb.append(preview);
        }
      }
    } else {
      els.customVideoMeta.textContent = "MP4、WebM，最大 48 MB，可循环播放";
      els.customVideoMeta.title = "";
      const preview = els.customVideoThumb.querySelector("video");
      if (preview) {
        preview.pause();
        preview.removeAttribute("src");
        preview.load();
        preview.remove();
      }
    }
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
    if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  function handleCustomVideoReady() {
    const video = els.wallpaperVideo;
    if (!video || !video.classList.contains("is-custom")) return;
    // Uploaded videos have no separate poster. Keep the decoded frame on pause.
    if (isCustomVideoActive() && video.readyState >= 2 && !video.error) {
      video.classList.add("is-active");
    }
  }

  function handleCustomVideoError() {
    const video = els.wallpaperVideo;
    if (!video || !video.classList.contains("is-custom")) return;
    console.warn("Mirage: 自定义视频无法播放");
    video.classList.remove("is-active");
    showToast("自定义视频无法播放，已切回场景");
    if (settings.backgroundMode === "custom-video") {
      settings.backgroundMode = "scene";
      applyState();
      void persistNow();
    }
  }

  function videoMotionAllowed() {
    return settings.motion && !reducedMotion.matches && !document.hidden;
  }

  // Return true while the custom video owns the shared player, even before
  // its first frame or when paused. The bundled player must not clear its URL.
  function syncCustomVideo() {
    const video = els.wallpaperVideo;
    if (!video) return false;
    const active = isCustomVideoActive();
    document.body.classList.toggle("has-custom-video", active);
    if (!active) {
      if (video.classList.contains("is-custom")) {
        video.pause();
        video.classList.remove("is-custom", "is-active");
        video.removeAttribute("src");
        video.load();
      }
      return false;
    }
    VIDEO_STATE.url = "";
    VIDEO_STATE.sceneKey = "";
    video.classList.add("is-custom");
    const url = ensureCustomVideoUrl();
    if (!url) return false;
    if (video.getAttribute("src") !== url) {
      video.classList.remove("is-active");
      video.removeAttribute("poster");
      video.src = url;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = "auto";
    }
    if (videoMotionAllowed()) {
      const promise = video.play();
      if (promise && typeof promise.catch === "function") promise.catch(() => {});
    } else if (!video.paused) {
      video.pause();
    }
    handleCustomVideoReady();
    return true;
  }

  function validateCustomVideo(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const probe = document.createElement("video");
      probe.preload = "metadata";
      probe.muted = true;
      probe.playsInline = true;
      const cleanup = () => {
        probe.removeAttribute("src");
        probe.load();
        URL.revokeObjectURL(url);
      };
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error("视频读取超时"));
      }, 8000);
      probe.addEventListener("loadedmetadata", () => {
        clearTimeout(timer);
        const hasSize = probe.videoWidth > 0 && probe.videoHeight > 0;
        cleanup();
        if (hasSize) resolve();
        else reject(new Error("无法读取视频画面"));
      }, { once: true });
      probe.addEventListener("error", () => {
        clearTimeout(timer);
        cleanup();
        reject(new Error("无法解码这段视频"));
      }, { once: true });
      probe.src = url;
    });
  }

  async function handleCustomVideoFile(file) {
    if (!file) return;
    const check = core.validateVideoFile(file);
    if (!check.ok) {
      showToast(check.error);
      return;
    }
    els.customVideoUpload.disabled = true;
    els.customVideoUploadLabel.textContent = "读取中…";
    try {
      await validateCustomVideo(file);
      const record = {
        id: VIDEO_WALLPAPER_ID,
        blob: file,
        name: file.name || "自定义视频",
        type: check.type,
        updatedAt: Date.now()
      };
      await mediaPut(record);
      customVideo.record = record;
      revokeCustomVideoUrl();
      settings.backgroundMode = "custom-video";
      applyState();
      const saved = await persistNow();
      if (saved) showToast("已更换动态背景");
    } catch (error) {
      console.warn("Mirage: 保存自定义视频失败", error);
      showToast("视频保存失败：本地空间可能不足，或文件已损坏");
    } finally {
      els.customVideoUpload.disabled = false;
      syncCustomVideoCard();
      if (els.customVideoInput) els.customVideoInput.value = "";
    }
  }

  async function useCustomVideo() {
    if (!customVideo.record) {
      showToast("还没有自定义视频");
      return;
    }
    settings.backgroundMode = "custom-video";
    applyState();
    await persistNow();
  }

  async function removeCustomVideo() {
    if (!customVideo.record) return;
    const record = customVideo.record;
    const previousMode = settings.backgroundMode;
    const previousImageMode = previousMode === "custom-video" ? "scene" : previousMode;
    try {
      await mediaDelete(VIDEO_WALLPAPER_ID);
    } catch (error) {
      console.warn("Mirage: 移除自定义视频失败", error);
      showToast("移除失败，请稍后重试");
      return;
    }
    customVideo.record = null;
    revokeCustomVideoUrl();
    if (settings.backgroundMode === "custom-video") {
      settings.backgroundMode = wallpapers.record ? "custom" : "scene";
    }
    applyState();
    await persistNow();
    showToast("已移除自定义视频", {
      actionLabel: "撤销",
      duration: 9000,
      onAction: async () => {
        try {
          await mediaPut(record);
          customVideo.record = record;
          settings.backgroundMode = previousMode === "custom-video" ? "custom-video" : previousImageMode;
          applyState();
          await persistNow();
        } catch (error) {
          console.warn("Mirage: 撤销移除视频失败", error);
          showToast("撤销失败，请重试");
        }
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* State → UI                                                          */
  /* ------------------------------------------------------------------ */

  function paintRange(input, output, value, suffix) {
    const min = Number(input.min);
    const max = Number(input.max);
    const percent = max > min ? ((value - min) / (max - min)) * 100 : 0;
    input.style.setProperty(
      "--fill",
      Math.min(100, Math.max(0, percent)).toFixed(2) + "%"
    );
    if (input.value !== String(value)) input.value = String(value);
    output.textContent = value + suffix;
  }

  function updateEngineMenuState() {
    for (const item of els.engineMenu.querySelectorAll(".engine-menu-item")) {
      item.setAttribute(
        "aria-checked",
        item.dataset.engine === settings.engine ? "true" : "false"
      );
    }
  }

  function applyEngineUI() {
    const engine = ENGINES[settings.engine] || ENGINES.bing;
    els.engineLogo.src = extensionAssetUrl(engine.icon);
    els.engineLogo.alt = "";
    els.engineName.textContent = engine.name;
    els.engineButton.setAttribute(
      "aria-label",
      "切换搜索引擎，当前为 " + engine.name
    );
    updateEngineMenuState();
  }

  function syncControls() {
    for (const input of els.sceneOptions.querySelectorAll(
      'input[name="scene-option"]'
    )) {
      input.checked =
        settings.backgroundMode === "scene" && input.value === settings.scene;
    }
    for (const input of els.engineOptions.querySelectorAll(
      'input[name="engine-option"]'
    )) {
      input.checked = input.value === settings.engine;
    }
    els.toggleMotion.checked = settings.motion;
    if (els.toggleSmooth) els.toggleSmooth.checked = settings.smoothMode;
    els.toggleClock.checked = settings.showClock;
    els.toggle24h.checked = settings.use24Hour;
    if (els.toggleSeconds) els.toggleSeconds.checked = settings.showSeconds;
    if (els.toggleRotateFavorites) els.toggleRotateFavorites.checked = settings.rotateFavoritesOnly;
    els.toggleShortcuts.checked = settings.showShortcuts;
    els.toggleQuote.checked = settings.showQuote;
    els.toggleSuggestions.checked = settings.searchSuggestions;
    els.togglePrefixes.checked = settings.searchPrefixes;
    els.toggleLunar.checked = settings.showLunar;
    els.toggleNotes.checked = settings.showNotes;
    els.toggleRotate.checked = settings.rotateWallpaper;
    els.toggleShortcutKeys.checked = settings.shortcutKeys;
    if (els.rotateInterval) {
      const value = String(settings.rotateInterval);
      if (els.rotateInterval.value !== value) els.rotateInterval.value = value;
    }
    updateHistoryClearButton();
    paintRange(
      els.glassBlur,
      els.glassBlurValue,
      settings.glassBlur,
      " px"
    );
    paintRange(
      els.sceneDim,
      els.sceneDimValue,
      settings.sceneDim,
      "%"
    );
    if (els.sceneVeil) {
      paintRange(els.sceneVeil, els.sceneVeilValue, settings.sceneVeil, "%");
    }
    updateEngineMenuState();
    syncWallpaperCard();
    syncCustomVideoCard();
    updateFavoritesUI();
  }

  function applyState(options = {}) {
    const shouldRenderShortcuts = Boolean(options.renderShortcuts) && !options.deferShortcuts;
    const shouldDeferShortcuts = Boolean(options.deferShortcuts);
    const root = document.documentElement;
    prepareBackgroundFade();
    root.dataset.scene = settings.scene;
    els.sceneLayer.style.backgroundImage = 'url("' + SCENES[settings.scene].image + '")';
    root.dataset.sceneType = core.getSceneType(settings.scene);
    root.dataset.motion = settings.motion ? "on" : "off";
    root.dataset.showShortcuts = settings.showShortcuts ? "on" : "off";
    root.dataset.showSeconds = settings.showSeconds ? "on" : "off";
    root.dataset.subject = core.isSubjectScene(settings.scene) ? "on" : "off";
    root.dataset.sceneVeil = String(settings.sceneVeil);
    applySmoothMode();
    root.style.setProperty("--glass-blur", settings.glassBlur + "px");
    root.style.setProperty("--scene-dim", String(settings.sceneDim / 100));
    root.style.setProperty("--scene-veil", String(settings.sceneVeil / 100));
    // The veil controls the edges independently of overall dimming.
    root.style.setProperty(
      "--scene-veil-alpha",
      String(Math.min(1.2, settings.sceneVeil / 50))
    );

    applyWallpaperDisplay();
    syncAnimeFx();
    applySceneUI();
    applyEngineUI();
    els.clockBlock.hidden = !settings.showClock;
    els.shortcutsSection.hidden = !settings.showShortcuts;
    els.quoteBlock.hidden = !settings.showQuote;
    syncLunarVisibility();
    // Keep focused note controls mounted when only the wallpaper changes.
    if (els.notesBlock) els.notesBlock.hidden = !settings.showNotes;
    syncRotation();
    updateClock();
    syncControls();
    if (!settings.searchSuggestions) closeSuggestions();
    else if (suggestionsOpen) refreshSuggestions();
    if (shouldRenderShortcuts) renderShortcuts();
    if (shouldDeferShortcuts) {
      scheduleIdle(() => {
        renderShortcuts();
        syncControls();
      });
    }
    if (options.renderShortcuts) preloadNextScenePhoto();
  }

  /**
   * The canonical scene order used by the "换一张风景" cycle and by the
   * automatic wallpaper rotation: SCENES definition order, which places the
   * anime group right after the photo presets.
   */
  function sceneCycleKeys(options = {}) {
    return core.getSceneCycle(settings, {
      favoritesOnly:
        options.favoritesOnly !== undefined
          ? options.favoritesOnly
          : settings.rotateFavoritesOnly
    });
  }

  function loadSceneImage(sceneKey) {
    const src = SCENES[sceneKey]?.image;
    if (!src) return null;
    if (prefetchedPhoto?.getAttribute("src") === src) return prefetchedPhoto;
    const image = new Image();
    image.decoding = "async";
    image.src = src;
    return image;
  }

  function clearBackgroundFade() {
    fadeRequest++;
    sceneFade?.cancel();
    sceneFade = null;
    const layer = els.previousScene;
    layer.hidden = true;
    layer.replaceChildren();
    layer.removeAttribute("style");
  }

  // Preserve the old artwork while the new poster decodes. The foreground
  // never joins this animation, even when a newer click interrupts a fade.
  function prepareBackgroundFade() {
    const next = settings.backgroundMode === "scene" ? settings.scene : settings.backgroundMode;
    if (next === shownScene) return;
    const previous = shownScene;
    shownScene = next;
    clearBackgroundFade();
    if (!previous || !SCENES[next] || !videoMotionAllowed()) return;

    const layer = els.previousScene;
    const still = getComputedStyle(els.sceneLayer);
    layer.style.backgroundImage = still.backgroundImage;
    layer.style.backgroundPosition = still.backgroundPosition;
    const video = els.wallpaperVideo;
    const image = els.wallpaperImage;
    const fromVideo = video.classList.contains("is-active") && video.readyState >= 2;
    const fromImage = document.body.classList.contains("has-custom") && image.naturalWidth;
    if (fromVideo || fromImage) {
      // Retain one frame, never a second playing video. Cap the copy at 1920px.
      const source = fromVideo ? video : image;
      const width = fromVideo ? video.videoWidth : image.naturalWidth;
      const height = fromVideo ? video.videoHeight : image.naturalHeight;
      const scale = Math.min(1, 1920 / Math.max(width, height));
      const frame = document.createElement("canvas");
      frame.width = Math.max(1, Math.round(width * scale));
      frame.height = Math.max(1, Math.round(height * scale));
      frame.style.objectPosition = getComputedStyle(source).objectPosition;
      const ctx = frame.getContext("2d");
      if (ctx && width && height && (fromVideo || image.complete)) {
        try {
          ctx.drawImage(source, 0, 0, frame.width, frame.height);
          layer.append(frame);
        } catch {
          // A detached or unavailable frame still has the scene image underneath.
        }
      }
    } else {
      layer.style.transform = still.transform;
    }
    layer.hidden = false;
    const token = fadeRequest;
    const poster = loadSceneImage(next);
    const reveal = () => {
      if (token !== fadeRequest) return;
      if (!videoMotionAllowed()) return clearBackgroundFade();
      sceneFade = layer.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 340, easing: "cubic-bezier(.32,0,.2,1)", fill: "forwards"
      });
      sceneFade.onfinish = () => {
        if (token === fadeRequest) clearBackgroundFade();
      };
    };
    poster.decode().then(reveal, reveal);
  }

  function applyScene(sceneKey) {
    if (!Object.prototype.hasOwnProperty.call(SCENES, sceneKey)) return;
    if (settings.scene === sceneKey && settings.backgroundMode === "scene") return;
    settings.scene = sceneKey;
    settings.backgroundMode = "scene";
    stopPreview();
    applyState();
    preloadNextScenePhoto();
    void persistNow();
  }

  function applySceneUI() {
    const scene = SCENES[settings.scene] || SCENES.winter;
    const customImage =
      settings.backgroundMode === "custom" &&
      Boolean(wallpapers.record && wallpapers.record.blob);
    const customVideo = isCustomVideoActive();
    const label = customVideo ? "自定义视频" : customImage ? "自定义" : scene.name;
    els.sceneCurrent.textContent = "当前 · " + label;
    els.sceneSwitchLabel.textContent = label;
    els.sceneSwitch.setAttribute("aria-label", "切换场景，当前为 " + label);
  }

  function isCustomBackgroundActive() {
    return (
      (settings.backgroundMode === "custom" &&
        Boolean(wallpapers.record && wallpapers.record.blob)) ||
      isCustomVideoActive()
    );
  }

  function sceneVideoSource(sceneKey, sceneMeta, customActive) {
    return customActive || !sceneMeta ? "" : core.getSceneVideo(sceneKey);
  }

  // A scene can combine a video with a transparent, animated detail layer.
  // Only a custom upload owns the full screen and suppresses the built-in art.
  function applyAnimeFxState() {
    const sceneMeta = SCENES[settings.scene] || SCENES.winter;
    const customActive = isCustomBackgroundActive();
    const root = document.documentElement;
    root.dataset.videoScene = isVideoSceneActive() ? "on" : "off";
    if (animeFx) {
      if (!customActive && els.wallpaperVideo.classList.contains("is-active")) {
        els.animeCanvas.dataset.videoActive = "true";
      } else {
        delete els.animeCanvas.dataset.videoActive;
      }
      animeFx.setScene(customActive ? "" : sceneMeta.anime || "");
      animeFx.setMotion(settings.motion);
      animeFx.setBlocked(customActive || document.body.classList.contains("has-custom"));
    }
    if (!videoMotionAllowed()) stopPreview();
  }

  function isVideoSceneActive() {
    if (isCustomBackgroundActive()) return isCustomVideoActive();
    // A broken / missing mp4 falls back to the still image + Canvas effect,
    // so the scene stops counting as a video scene once it has failed.
    if (VIDEO_STATE.brokenScene === settings.scene) return false;
    return Boolean(sceneVideoSource(settings.scene, SCENES[settings.scene], false));
  }

  function applySmoothMode() {
    const root = document.documentElement;
    root.dataset.smooth = settings.smoothMode ? "on" : "off";
  }

  function syncAnimeFx() {
    if (!videoMotionAllowed() && !els.previousScene.hidden) clearBackgroundFade();
    const customVideoActive = syncCustomVideo();
    if (!customVideoActive) syncSceneVideo();
    applyAnimeFxState();
  }

  /* ------------------------------------------------------------------ */
  /* Video wallpapers (v0.12)                                            */
  /* ------------------------------------------------------------------ */

  const VIDEO_STATE = {
    sceneKey: "",
    url: "",
    brokenScene: ""
  };

  /**
   * Drives the full-bleed `<video>` layer for scenes that declare a
   * `video` mp4. Returns true when the video
   * is the active background, so the effect can follow the moving artwork.
   *
   * Rules:
   *   - only an anime scene with `video` and the built-in background (not a
   *     custom upload) uses the video;
   *   - the source is attached lazily and `poster` points at the still WebP,
   *     so a missing / undecodable mp4 simply fires `error` and the page
   *     keeps the still image + Canvas effects (no console noise, no error);
   *   - 「背景动效」 off or prefers-reduced-motion stops playback and shows
   *     the poster; the page being hidden pauses and visible resumes;
   *   - a video that reported `error` for the current scene is remembered so
   *     syncs (theme toggles etc.) do not retry the broken file.
   */
  function syncSceneVideo() {
    const video = els.wallpaperVideo;
    if (!video) return false;
    const sceneMeta = SCENES[settings.scene] || SCENES.winter;
    const sceneKey = settings.scene;
    const customActive = isCustomBackgroundActive();
    if (customActive) {
      // Custom image / video owns the background: release the scene video so
      // it never competes for the shared element.
      if (VIDEO_STATE.url) {
        video.pause();
        video.classList.remove("is-active", "is-custom");
        video.removeAttribute("src");
        video.removeAttribute("poster");
        video.load();
        VIDEO_STATE.url = "";
        VIDEO_STATE.sceneKey = "";
      }
      return false;
    }
    const source = sceneVideoSource(sceneKey, sceneMeta, customActive);
    // Re-try after the user switched away and back: only a scene switch
    // resets the remembered failure.
    if (VIDEO_STATE.sceneKey !== sceneKey) {
      VIDEO_STATE.sceneKey = sceneKey;
      if (VIDEO_STATE.brokenScene === sceneKey) VIDEO_STATE.brokenScene = "";
    }
    const broken = Boolean(source) && VIDEO_STATE.brokenScene === sceneKey;
    const wanted = Boolean(source) && !broken;

    if (!wanted) {
      if (VIDEO_STATE.url) {
        video.pause();
        video.classList.remove("is-active");
        video.removeAttribute("src");
        video.removeAttribute("poster");
        video.load();
        VIDEO_STATE.url = "";
      }
      return false;
    }

    const shouldPlay = videoMotionAllowed();

    // 场景切换 / 首次进入时再挂载源与 poster，避免为所有场景预加载 mp4。
    if (VIDEO_STATE.url !== source) {
      VIDEO_STATE.url = source;
      video.classList.remove("is-active", "is-custom");
      if (sceneMeta.image) video.setAttribute("poster", sceneMeta.image);
      else video.removeAttribute("poster");
      video.setAttribute("src", source);
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = "auto";
    }

    if (shouldPlay && video.paused) {
      const promise = video.play();
      if (promise && typeof promise.catch === "function") {
        // The bundled mp4 may be missing; `error` handles the fallback, and
        // an autoplay rejection is harmless (the still image stays visible).
        promise.catch(() => {});
      }
    } else if (!shouldPlay) {
      // 动效关闭 / 系统减少动效 / 页面隐藏：停在 poster（静态 WebP）。
      if (!video.paused) video.pause();
      video.classList.remove("is-active");
    }

    // Only claim the background once the video actually has frames; if it
    // fails, fall back to the still image + Canvas effect.
    const hasFrame =
      !video.error && video.readyState >= 2 && shouldPlay && !video.paused;
    if (hasFrame) video.classList.add("is-active");
    else video.classList.remove("is-active");
    return hasFrame;
  }

  function handleVideoReady() {
    const video = els.wallpaperVideo;
    if (!video) return;
    if (video.classList.contains("is-custom")) {
      handleCustomVideoReady();
      return;
    }
    if (!VIDEO_STATE.url || video.error) return;
    if (video.readyState >= 2 && !video.paused) syncAnimeFx();
  }

  function handleVideoError() {
    const video = els.wallpaperVideo;
    if (!video) return;
    if (video.classList.contains("is-custom")) {
      handleCustomVideoError();
      return;
    }
    if (!VIDEO_STATE.url) return;
    // A missing or undecodable mp4 must never break the page: remember the
    // scene and fall back to the still image + Canvas effects.
    VIDEO_STATE.brokenScene = settings.scene;
    VIDEO_STATE.url = "";
    video.classList.remove("is-active");
    video.removeAttribute("src");
    video.removeAttribute("poster");
    video.load();
    syncAnimeFx();
  }

  // Only the hovered or keyboard-focused tile needs a decoder or Canvas loop.
  function stopPreview() {
    if (!activePreview) return;
    const { timer, video, fx, canvas } = activePreview;
    clearTimeout(timer);
    if (video) {
      video.pause();
      video.classList.remove("is-ready");
      video.removeAttribute("src");
      video.load();
    }
    fx?.destroy();
    canvas?.remove();
    activePreview = null;
  }

  function startPreview(tile, scene) {
    if (activePreview?.tile === tile) return;
    stopPreview();
    if (!scene.anime || !videoMotionAllowed() || !els.settingsDialog.open) return;
    const entry = { tile };
    activePreview = entry;
    entry.timer = setTimeout(() => {
      if (tile.hidden || !els.settingsDialog.open || !videoMotionAllowed()) return;
      const video = tile.querySelector("video");
      if (video) {
        entry.video = video;
        video.src = scene.video;
        video.play().catch(() => {});
      }
      if (animeFxApi) {
        const canvas = makeEl("canvas", "scene-thumb-fx");
        tile.querySelector(".scene-thumb").append(canvas);
        entry.canvas = canvas;
        entry.fx = animeFxApi.createAnimeFx(canvas);
        entry.fx.setScene(scene.anime);
      }
    }, 140);
  }

  function cycleScene() {
    const keys = sceneCycleKeys();
    if (!keys.length) return;
    // A custom background (image or video) starts the cycle from the first
    // scene; otherwise continue after the current scene.
    const next = core.getNextScene(settings.scene, settings, {
      favoritesOnly: settings.rotateFavoritesOnly
    });
    if (next) applyScene(next);
  }

  /* ------------------------------------------------------------------ */
  /* Automatic wallpaper rotation                                        */
  /* ------------------------------------------------------------------ */

  function syncRotation() {
    clearTimeout(rotateTimer);
    rotateTimer = null;
    if (!settings.rotateWallpaper) {
      rotateAnchor = 0;
      return;
    }
    if (!rotateAnchor) rotateAnchor = Date.now();
    scheduleRotation();
  }

  function scheduleRotation() {
    clearTimeout(rotateTimer);
    rotateTimer = null;
    if (!settings.rotateWallpaper) return;
    const interval = Math.max(1, settings.rotateInterval) * 60000;
    rotateTimer = setTimeout(() => {
      rotateTimer = null;
      if (!settings.rotateWallpaper || document.hidden) {
        scheduleRotation();
        return;
      }
      if (settings.backgroundMode === "scene") {
        const next = core.getNextScene(settings.scene, settings, {
          favoritesOnly: settings.rotateFavoritesOnly
        });
        if (next) applyScene(next);
      }
      rotateAnchor = Date.now();
      scheduleRotation();
    }, Math.max(60000, interval));
  }

  function setEngine(engineKey) {
    if (!Object.prototype.hasOwnProperty.call(ENGINES, engineKey)) return;
    if (settings.engine === engineKey) return;
    settings.engine = engineKey;
    applyEngineUI();
    syncControls();
    void persistNow();
  }

  /* ------------------------------------------------------------------ */
  /* Clock                                                               */
  /* ------------------------------------------------------------------ */

  function updateClock() {
    const now = new Date();
    const parts = core.getClockParts(now, settings.use24Hour, settings.showSeconds);
    const separator = parts.main.indexOf(":");
    els.clockHours.textContent =
      separator >= 0 ? parts.main.slice(0, separator) : parts.main;
    els.clockMinutes.textContent =
      separator >= 0 ? parts.main.slice(separator + 1) : "";
    els.clockPeriod.textContent = parts.period;
    els.clockPeriod.hidden = !parts.period;
    if (els.clockSeconds) {
      els.clockSeconds.textContent = parts.rawSeconds;
      els.clockSeconds.hidden = !settings.showSeconds;
    }
    const hour = now.getHours();
    els.greeting.textContent = core.getGreeting(hour);
    els.dateLabel.textContent = core.getDateLabel(now).replace(" · 星期", " 周");
    els.daypartUse.setAttribute(
      "href",
      hour < 6 || hour >= 18 ? "#i-moon" : "#i-sun"
    );
    els.clock.dateTime = now.toISOString();
    updateLunar(now);
  }

  function updateLunar(now) {
    if (!els.lunarLabel) return;
    if (!settings.showLunar) {
      if (lastLunarText) {
        els.lunarLabel.textContent = "";
        lastLunarText = "";
      }
      return;
    }
    const label = core.getLunarLabel(now);
    if (label !== lastLunarText) {
      els.lunarLabel.textContent = label;
      lastLunarText = label;
    }
  }

  function syncLunarVisibility() {
    if (!els.lunarLabel) return;
    els.lunarLabel.hidden = !settings.showLunar || !settings.showClock;
    if (!els.lunarLabel.hidden) updateLunar(new Date());
  }

  function scheduleClock() {
    clearTimeout(mainClockTimer);
    const now = new Date();
    const tickMs = settings.showSeconds ? 1000 : 60000;
    const elapsed = settings.showSeconds
      ? now.getMilliseconds()
      : now.getSeconds() * 1000 + now.getMilliseconds();
    const delay = tickMs - elapsed + 30;
    mainClockTimer = setTimeout(() => {
      updateClock();
      scheduleClock();
    }, Math.max(120, delay));
  }

  /* ------------------------------------------------------------------ */
  /* Random literary line                                                */
  /* ------------------------------------------------------------------ */

  function renderQuote() {
    const quote = core.pickRandomQuote({ excludeId: currentQuoteId });
    if (!quote) return;
    currentQuoteId = quote.id;
    els.quoteText.textContent = quote.text;
    els.quoteKind.textContent = quote.kind;
    els.quoteSource.textContent = core.formatQuoteSource(quote);
  }

  function shuffleQuote() {
    if (quoteSwapTimer) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduceMotion) {
      renderQuote();
      return;
    }
    els.quoteBlock.classList.add("is-swapping");
    quoteSwapTimer = setTimeout(() => {
      renderQuote();
      els.quoteBlock.classList.remove("is-swapping");
      quoteSwapTimer = null;
    }, 150);
  }

  /* ------------------------------------------------------------------ */
  /* Search and engine menu                                              */
  /* ------------------------------------------------------------------ */

  function suggestionIconName(kind) {
    if (kind === "history") return "history";
    if (kind === "generated") return "sparkles";
    if (kind === "navigate" || kind === "shortcut") return "arrow-up-right";
    return "search";
  }

  function closeSuggestions() {
    suggestions = [];
    suggestionsOpen = false;
    activeSuggestionIndex = -1;
    updatePrefixHint(null);
    els.searchSuggestions.hidden = true;
    els.searchSuggestions.replaceChildren();
    els.query.setAttribute("aria-expanded", "false");
    els.query.removeAttribute("aria-activedescendant");
  }

  function refreshSuggestions() {
    if (
      !settings.searchSuggestions ||
      queryComposing ||
      engineMenuOpen ||
      document.activeElement !== els.query ||
      document.querySelector("dialog[open]")
    ) {
      closeSuggestions();
      return;
    }
    const raw = els.query.value.trim();
    if (!raw) {
      closeSuggestions();
      return;
    }
    let items;
    const prefix = settings.searchPrefixes ? core.parseSearchPrefix(raw) : null;
    if (prefix) {
      // A bare prefix ("g ") only explains what Enter will do; a prefix with
      // a query suggests terms for the explicit engine.
      updatePrefixHint(prefix);
      items = prefix.query
        ? suggest.generateSuggestions(raw, {
            history: searchHistory,
            shortcuts: settings.shortcuts,
            limit: 8,
            parsePrefix: core.parseSearchPrefix
          })
        : [];
    } else {
      updatePrefixHint(null);
      if (core.navigationTarget(raw)) {
        items = [{ text: raw, kind: "navigate", hint: "打开网址" }];
      } else {
        items = suggest.generateSuggestions(raw, {
          history: searchHistory,
          shortcuts: settings.shortcuts,
          limit: 8
        });
      }
    }
    if (!items.length) {
      closeSuggestions();
      return;
    }
    suggestions = items;
    activeSuggestionIndex = -1;
    renderSuggestions();
    suggestionsOpen = true;
    els.searchSuggestions.hidden = false;
    els.query.setAttribute("aria-expanded", "true");
    els.query.removeAttribute("aria-activedescendant");
  }

  function updatePrefixHint(prefix) {
    if (!els.prefixHint) return;
    if (!prefix) {
      els.prefixHint.hidden = true;
      els.prefixHint.textContent = "";
      return;
    }
    const engine = ENGINES[prefix.engine] || ENGINES.bing;
    const queryText = prefix.query;
    let text;
    if (queryText && core.navigationTarget(queryText)) {
      text = "按 Enter 直接打开网址「" + queryText + "」";
    } else if (queryText) {
      text = "按 Enter 用 " + engine.name + " 搜索「" + queryText + "」";
    } else {
      text = "输入关键词后按 Enter 用 " + engine.name + " 搜索";
    }
    if (els.prefixHint.textContent !== text) els.prefixHint.textContent = text;
    els.prefixHint.hidden = false;
  }

  function renderSuggestions() {
    const fragment = document.createDocumentFragment();
    suggestions.forEach((item, index) => {
      const option = makeEl("button", "search-suggestion");
      option.type = "button";
      option.id = "search-suggestion-" + index;
      option.dataset.index = String(index);
      option.dataset.kind = item.kind;
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", "false");
      option.tabIndex = -1;

      const icon = makeIcon(suggestionIconName(item.kind));
      icon.classList.add("search-suggestion-icon");
      option.append(icon);
      if (item.prefix) {
        option.append(makeEl("span", "search-suggestion-prefix", item.prefix));
      }
      option.append(makeEl("span", "search-suggestion-text", item.text));
      if (item.hint) {
        option.append(makeEl("span", "search-suggestion-hint", item.hint));
      }
      if (item.kind === "history") {
        const remove = makeEl("button", "search-suggestion-delete");
        remove.type = "button";
        remove.tabIndex = -1;
        remove.title = "删除这条最近搜索";
        remove.setAttribute("aria-label", "删除最近搜索：" + item.text);
        remove.append(makeIcon("close"));
        remove.addEventListener("mousedown", (event) => event.preventDefault());
        remove.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          void removeHistoryEntry(item.text);
        });
        option.append(remove);
      }
      option.addEventListener("mousedown", (event) => event.preventDefault());
      option.addEventListener("click", () => chooseSuggestion(index));
      option.addEventListener("pointerenter", () =>
        setActiveSuggestion(index, false)
      );
      fragment.append(option);
    });
    els.searchSuggestions.replaceChildren(fragment);
  }

  function setActiveSuggestion(index, shouldScroll = true) {
    activeSuggestionIndex = index;
    const options = Array.from(els.searchSuggestions.children);
    options.forEach((option, optionIndex) => {
      const active = optionIndex === index;
      option.classList.toggle("is-active", active);
      option.setAttribute("aria-selected", active ? "true" : "false");
      if (active && shouldScroll) {
        option.scrollIntoView({ block: "nearest" });
      }
    });
    if (index >= 0 && options[index]) {
      els.query.setAttribute("aria-activedescendant", options[index].id);
    } else {
      els.query.removeAttribute("aria-activedescendant");
    }
  }

  function moveSuggestion(delta) {
    if (!suggestionsOpen || !suggestions.length) return;
    const next =
      activeSuggestionIndex < 0
        ? delta > 0
          ? 0
          : suggestions.length - 1
        : (activeSuggestionIndex + delta + suggestions.length) %
          suggestions.length;
    setActiveSuggestion(next, true);
  }

  function getActiveSuggestion() {
    if (!suggestionsOpen || activeSuggestionIndex < 0) return null;
    return suggestions[activeSuggestionIndex] || null;
  }

  function chooseSuggestion(index) {
    const item = suggestions[index];
    if (!item) return;
    els.query.value = item.text;
    closeSuggestions();
    handleSearch(item);
  }

  /** Remembers only actual searches, never direct navigations (URLs or shortcuts). */
  function shouldRememberSuggestion(item) {
    if (!item) return false;
    if (item.url) return false;
    return (
      item.kind === "history" ||
      item.kind === "curated" ||
      item.kind === "generated"
    );
  }

  function handleSearch(preferredSuggestion = null) {
    const chosen = preferredSuggestion || getActiveSuggestion();
    const raw = chosen ? chosen.text : els.query.value;
    let destination;
    if (chosen && chosen.url) {
      // A shortcut row opens its site (also when a prefix was typed: "g git").
      destination = chosen.url;
    } else {
      const typedPrefix =
        !chosen && settings.searchPrefixes ? core.parseSearchPrefix(raw) : null;
      const engineForQuery =
        (chosen && chosen.engine) ||
        (typedPrefix && typedPrefix.engine) ||
        settings.engine;
      const queryText = typedPrefix ? typedPrefix.query : raw;
      destination = core.resolveQuery(queryText, engineForQuery, {
        prefixes: false
      });
    }
    if (!destination) {
      els.searchForm.classList.remove("is-shaking");
      void els.searchForm.offsetWidth;
      els.searchForm.classList.add("is-shaking");
      els.query.focus();
      return;
    }
    const prefix = settings.searchPrefixes ? core.parseSearchPrefix(raw) : null;
    const typedQuery = prefix ? prefix.query : raw;
    const shouldRemember = chosen
      ? shouldRememberSuggestion(chosen)
      : Boolean(typedQuery) && !core.navigationTarget(typedQuery);
    const recordText = chosen ? chosen.text : typedQuery;
    closeSuggestions();
    if (!shouldRemember || !settings.searchSuggestions) {
      window.location.assign(destination);
      return;
    }
    void rememberSearch(recordText).finally(() => {
      window.location.assign(destination);
    });
  }

  function renderEngineMenu() {
    const fragment = document.createDocumentFragment();
    for (const [key, engine] of Object.entries(ENGINES)) {
      const item = makeEl("button", "engine-menu-item");
      item.type = "button";
      item.dataset.engine = key;
      item.setAttribute("role", "menuitemradio");
      item.setAttribute("aria-checked", "false");
      item.tabIndex = -1;

      const mark = document.createElement("img");
      mark.className = "engine-menu-mark";
      mark.src = extensionAssetUrl(engine.icon);
      mark.alt = "";
      mark.width = 21;
      mark.height = 21;
      mark.draggable = false;
      const label = makeEl("span", "engine-menu-name", engine.name);
      const check = makeIcon("check");
      check.classList.add("engine-menu-check");

      item.append(mark, label, check);
      item.addEventListener("click", () => {
        setEngine(key);
        closeEngineMenu();
        els.query.focus({ preventScroll: true });
      });
      fragment.append(item);
    }
    els.engineMenu.replaceChildren(fragment);
  }

  function openEngineMenu(focusMode = "selected") {
    if (engineMenuOpen) return;
    closeSuggestions();
    engineMenuOpen = true;
    els.engineMenu.hidden = false;
    els.engineButton.setAttribute("aria-expanded", "true");
    updateEngineMenuState();
    requestAnimationFrame(() => {
      const items = Array.from(
        els.engineMenu.querySelectorAll(".engine-menu-item")
      );
      if (!items.length) return;
      let index = items.findIndex(
        (item) => item.dataset.engine === settings.engine
      );
      if (index < 0) index = 0;
      if (focusMode === "first") index = 0;
      if (focusMode === "last") index = items.length - 1;
      items[index].focus({ preventScroll: true });
    });
  }

  function closeEngineMenu(options = {}) {
    if (!engineMenuOpen) return;
    engineMenuOpen = false;
    els.engineMenu.hidden = true;
    els.engineButton.setAttribute("aria-expanded", "false");
    if (options.focusTrigger) {
      els.engineButton.focus({ preventScroll: true });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Shortcuts                                                           */
  /* ------------------------------------------------------------------ */

  function renderShortcuts() {
    const fragment = document.createDocumentFragment();

    settings.shortcuts.forEach((shortcut, index) => {
      const slot = makeEl("div", "shortcut-slot");
      slot.dataset.id = shortcut.id;

      const link = makeEl("a", "shortcut");
      link.href = shortcut.url;
      link.rel = "noreferrer noopener";
      link.title = shortcut.title;
      if (index < 9) {
        link.dataset.hotkey = String(index + 1);
        if (settings.shortcutKeys) {
          link.setAttribute("aria-keyshortcuts", String(index + 1));
        }
      }

      const iconWrap = makeEl("span", "shortcut-icon");
      iconWrap.style.setProperty(
        "--hue",
        String(hueFor(shortcut.title + shortcut.url))
      );
      const fallback = makeEl(
        "span",
        "shortcut-fallback",
        firstChar(shortcut.title)
      );
      fallback.setAttribute("aria-hidden", "true");
      iconWrap.append(fallback);

      const siteIconFile = siteIconForUrl(shortcut.url);
      if (siteIconFile) {
        iconWrap.classList.add("has-site-icon");
        iconWrap.dataset.site = siteIconFile.split("/").pop().split(".")[0];
        const siteIcon = document.createElement("img");
        siteIcon.className = "shortcut-site-icon";
        siteIcon.src = extensionAssetUrl(siteIconFile);
        siteIcon.alt = "";
        siteIcon.width = 28;
        siteIcon.height = 28;
        siteIcon.draggable = false;
        siteIcon.addEventListener(
          "error",
          () => iconWrap.classList.remove("has-site-icon"),
          { once: true }
        );
        iconWrap.append(siteIcon);
      }

      const label = makeEl("span", "shortcut-label", shortcut.title);
      link.append(iconWrap, label);

      const tools = makeEl("div", "shortcut-tools");
      const editButton = makeEl("button", "shortcut-tool");
      editButton.type = "button";
      editButton.dataset.action = "edit";
      editButton.title = "编辑";
      editButton.setAttribute("aria-label", "编辑 " + shortcut.title);
      editButton.append(makeIcon("pencil"));

      const deleteButton = makeEl("button", "shortcut-tool");
      deleteButton.type = "button";
      deleteButton.dataset.action = "delete";
      deleteButton.title = "删除";
      deleteButton.setAttribute("aria-label", "删除 " + shortcut.title);
      deleteButton.append(makeIcon("trash"));
      tools.append(editButton, deleteButton);

      slot.append(link, tools);
      fragment.append(slot);
    });

    const limitReached = settings.shortcuts.length >= LIMITS.maxShortcuts;
    const addSlot = makeEl("div", "shortcut-slot add-slot");
    const addButton = makeEl("button", "shortcut-add");
    addButton.type = "button";
    addButton.title = limitReached
      ? "最多添加 " + LIMITS.maxShortcuts + " 个快捷入口"
      : "添加快捷方式";
    addButton.setAttribute(
      "aria-label",
      limitReached ? "已达到快捷入口数量上限" : "添加快捷方式"
    );
    if (limitReached) addButton.classList.add("is-full");

    const addIcon = makeEl("span", "shortcut-add-icon");
    addIcon.append(makeIcon(limitReached ? "check" : "plus"));
    const addLabel = makeEl(
      "span",
      "shortcut-add-label",
      limitReached ? "已满" : "添加"
    );
    addButton.append(addIcon, addLabel);
    addButton.addEventListener("click", () => {
      if (limitReached) {
        showToast("最多添加 " + LIMITS.maxShortcuts + " 个快捷入口");
        return;
      }
      openShortcutDialog(null);
    });
    addSlot.append(addButton);
    fragment.append(addSlot);

    els.shortcuts.replaceChildren(fragment);
  }

  function focusShortcut(id) {
    const slot = Array.from(els.shortcuts.querySelectorAll(".shortcut-slot")).find(
      (node) => node.dataset.id === id
    );
    const link = slot && slot.querySelector(".shortcut");
    if (link) link.focus({ preventScroll: true });
  }

  function focusAddShortcut() {
    const add = els.shortcuts.querySelector(".shortcut-add");
    if (add) add.focus({ preventScroll: true });
  }

  function setShortcutError(message) {
    const hasError = Boolean(message);
    els.shortcutError.hidden = !hasError;
    els.shortcutError.textContent = message || "";
    if (hasError) {
      els.shortcutUrl.setAttribute("aria-invalid", "true");
    } else {
      els.shortcutUrl.removeAttribute("aria-invalid");
    }
  }

  function openShortcutDialog(shortcut) {
    editingShortcutId = shortcut ? shortcut.id : null;
    els.shortcutForm.reset();
    setShortcutError("");
    els.shortcutDialogTitle.textContent = shortcut
      ? "编辑快捷方式"
      : "添加快捷方式";
    els.shortcutSave.textContent = shortcut ? "保存" : "添加";
    els.shortcutUrl.value = shortcut ? shortcut.url : "";
    els.shortcutTitle.value = shortcut ? shortcut.title : "";
    if (!els.shortcutDialog.open) els.shortcutDialog.showModal();
    placeToast();
    requestAnimationFrame(() => {
      els.shortcutUrl.focus({ preventScroll: true });
      els.shortcutUrl.select();
    });
  }

  function closeShortcutDialog() {
    if (els.shortcutDialog.open) els.shortcutDialog.close();
  }

  async function handleShortcutSubmit(event) {
    event.preventDefault();
    const url = core.normalizeUrl(els.shortcutUrl.value);
    if (!url) {
      setShortcutError("请输入有效的 http 或 https 网址，例如 github.com");
      els.shortcutUrl.focus();
      return;
    }

    const isEdit = Boolean(editingShortcutId);
    const duplicate = settings.shortcuts.find(
      (shortcut) => shortcut.url === url && shortcut.id !== editingShortcutId
    );
    if (duplicate) {
      setShortcutError("这个网址已经在快捷入口里了（" + duplicate.title + "）");
      els.shortcutUrl.focus();
      return;
    }

    if (!isEdit && settings.shortcuts.length >= LIMITS.maxShortcuts) {
      setShortcutError("最多添加 " + LIMITS.maxShortcuts + " 个快捷入口");
      return;
    }

    const normalized = core.normalizeShortcut({
      id: editingShortcutId || core.makeId(),
      title: els.shortcutTitle.value,
      url
    });
    if (!normalized) {
      setShortcutError("请输入有效网址");
      return;
    }

    if (isEdit) {
      const existing = settings.shortcuts.find(
        (shortcut) => shortcut.id === editingShortcutId
      );
      if (!existing) {
        setShortcutError("这个快捷入口已经不存在了，请关闭后重试");
        return;
      }
      Object.assign(existing, normalized);
    } else {
      settings.shortcuts.push(normalized);
    }

    const focusId = normalized.id;
    els.shortcutDialog.close();
    renderShortcuts();
    requestAnimationFrame(() => focusShortcut(focusId));
    const saved = await persistNow();
    if (saved) showToast(isEdit ? "已保存修改" : "已添加快捷方式");
  }

  async function deleteShortcut(id) {
    const index = settings.shortcuts.findIndex(
      (shortcut) => shortcut.id === id
    );
    if (index < 0) return;
    const removed = settings.shortcuts.splice(index, 1)[0];
    renderShortcuts();
    requestAnimationFrame(focusAddShortcut);
    await persistNow();
    showToast("已删除「" + removed.title + "」", {
      actionLabel: "撤销",
      duration: 9000,
      onAction: async () => {
        if (settings.shortcuts.length >= LIMITS.maxShortcuts) {
          showToast("快捷入口已达上限，无法撤销");
          return;
        }
        if (settings.shortcuts.some((item) => item.id === removed.id)) return;
        const target = Math.min(index, settings.shortcuts.length);
        settings.shortcuts.splice(target, 0, removed);
        renderShortcuts();
        requestAnimationFrame(() => focusShortcut(removed.id));
        await persistNow();
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Static option builders                                              */
  /* ------------------------------------------------------------------ */

  function createFavoriteButton(key, scene) {
    const button = makeEl("button", "scene-fav");
    button.type = "button";
    const on = settings.scenes.includes(key);
    button.setAttribute("aria-pressed", on ? "true" : "false");
    button.setAttribute("aria-label", (on ? "取消收藏：" : "收藏场景：") + scene.name);
    button.title = on ? "取消收藏" : "收藏，仅轮换收藏时使用";
    button.append(makeIcon("star"));
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      toggleFavorite(key);
    });
    return button;
  }

  function toggleFavorite(key) {
    if (!Object.prototype.hasOwnProperty.call(SCENES, key)) return;
    settings.scenes = core.toggleFavoriteScene(settings.scenes, key);
    updateFavoritesUI();
    void persistNow();
  }

  function updateFavoritesUI() {
    els.favoritesCount.textContent = String(settings.scenes.length);
    updateGallery();
  }

  function updateGallery() {
    let visible = 0;
    for (const button of els.sceneFilters.children) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === galleryFilter));
    }
    for (const tile of els.sceneOptions.children) {
      const key = tile.dataset.key;
      const favorite = settings.scenes.includes(key);
      const star = tile.querySelector(".scene-fav");
      star.setAttribute("aria-pressed", String(favorite));
      star.setAttribute("aria-label", (favorite ? "取消收藏：" : "收藏场景：") + SCENES[key].name);
      star.title = favorite ? "取消收藏" : "收藏";
      tile.hidden = galleryFilter === "favorites" && !favorite;
      if (tile.hidden && activePreview?.tile === tile) stopPreview();
      if (!tile.hidden) visible++;
    }
    els.sceneOptions.hidden = !visible;
    els.sceneEmpty.hidden = visible > 0;
  }

  function createVideoThumbPreview(host) {
    const video = makeEl("video", "scene-video-preview");
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "none";
    video.tabIndex = -1;
    video.addEventListener("playing", () => {
      if (video.paused || !video.getAttribute("src")) return;
      video.classList.add("is-ready");
      const canvas = host.querySelector("canvas");
      if (canvas) canvas.dataset.videoActive = "true";
    });
    video.addEventListener("error", () => {
      video.classList.remove("is-ready");
      const canvas = host.querySelector("canvas");
      if (canvas) delete canvas.dataset.videoActive;
    });
    host.append(video);
  }

  function renderStaticOptions() {
    const sceneFragment = document.createDocumentFragment();
    for (const [key, scene] of Object.entries(SCENES)) {
      const tile = makeEl("div", "scene-tile");
      tile.dataset.key = key;
      const label = makeEl("label", "scene-choice");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "scene-option";
      input.value = key;
      input.className = "sr-only";
      input.setAttribute("aria-label", scene.name + (scene.anime ? "，动态壁纸" : ""));

      const thumb = makeEl("span", "scene-thumb");
      thumb.setAttribute("aria-hidden", "true");
      thumb.style.backgroundImage = scene.preview;
      if (scene.video) createVideoThumbPreview(thumb);
      if (scene.anime) {
        const badge = makeEl("span", "scene-dynamic", "动态");
        badge.prepend(makeIcon("sparkles"));
        thumb.append(badge);
      }
      const tick = makeEl("span", "scene-tick");
      tick.append(makeIcon("check"));
      label.append(input, thumb, makeEl("span", "scene-name", scene.name), tick);
      tile.append(label, createFavoriteButton(key, scene));
      tile.addEventListener("pointerenter", event => {
        if (event.pointerType !== "touch") startPreview(tile, scene);
      });
      tile.addEventListener("focusin", event => {
        if (event.target.matches(":focus-visible")) startPreview(tile, scene);
      });
      const leave = () => {
        if (activePreview?.tile === tile) stopPreview();
      };
      tile.addEventListener("pointerleave", leave);
      tile.addEventListener("focusout", leave);
      sceneFragment.append(tile);
    }
    els.sceneOptions.replaceChildren(sceneFragment);

    const engineFragment = document.createDocumentFragment();
    for (const [key, engine] of Object.entries(ENGINES)) {
      const label = makeEl("label", "engine-option");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "engine-option";
      input.value = key;
      input.className = "sr-only";

      const mark = document.createElement("img");
      mark.className = "engine-option-mark";
      mark.src = extensionAssetUrl(engine.icon);
      mark.alt = "";
      mark.width = 22;
      mark.height = 22;
      mark.draggable = false;
      const name = makeEl("span", "engine-option-name", engine.name);
      const check = makeIcon("check");
      check.classList.add("engine-check");
      label.append(input, mark, name, check);
      engineFragment.append(label);
    }
    els.engineOptions.replaceChildren(engineFragment);
  }

  /* ------------------------------------------------------------------ */
  /* Toast (top-layer popover so it stays visible above dialogs)          */
  /* ------------------------------------------------------------------ */

  /**
   * A modal dialog makes everything outside it inert, including popovers.
   * Keep the toast inside the currently open dialog (or back on <body>) so
   * its "undo" button stays clickable while settings are being changed.
   */
  function placeToast() {
    const openDialogs = document.querySelectorAll("dialog[open]");
    const host = openDialogs.length
      ? openDialogs[openDialogs.length - 1]
      : document.body;
    if (els.toast.parentElement === host) return;
    const wasOpen = els.toast.matches(":popover-open");
    if (wasOpen) {
      try {
        els.toast.hidePopover();
      } catch {
        // Ignore and try to show it again below.
      }
    }
    host.append(els.toast);
    if (wasOpen) {
      try {
        els.toast.showPopover();
      } catch (error) {
        console.warn("Mirage: 无法移动提示条", error);
      }
    }
  }

  function showToast(message, options = {}) {
    const duration = Number.isFinite(options.duration)
      ? options.duration
      : 3200;
    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);
    const sequence = ++toastSequence;
    const hasAction =
      typeof options.onAction === "function" && Boolean(options.actionLabel);
    toastActionHandler = hasAction ? options.onAction : null;
    els.toastMessage.textContent = message;
    els.toast.classList.toggle("has-action", hasAction);
    els.toastAction.hidden = !hasAction;
    els.toastAction.disabled = false;
    els.toastAction.textContent = hasAction ? options.actionLabel : "";

    placeToast();
    try {
      if (!els.toast.matches(":popover-open")) els.toast.showPopover();
    } catch (error) {
      console.warn("Mirage: 无法显示提示条", error);
    }
    els.toast.classList.remove("is-visible");
    void els.toast.offsetWidth;
    els.toast.classList.add("is-visible");

    toastTimer = setTimeout(() => {
      if (sequence === toastSequence) hideToast();
    }, duration);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);
    els.toast.classList.remove("is-visible");
    const sequence = toastSequence;
    toastHideTimer = setTimeout(() => {
      if (sequence !== toastSequence) return;
      try {
        if (els.toast.matches(":popover-open")) els.toast.hidePopover();
      } catch {
        // The popover might already be closed by the browser.
      }
      toastActionHandler = null;
    }, 230);
  }

  async function handleToastAction() {
    const handler = toastActionHandler;
    if (!handler) return;
    const sequence = toastSequence;
    els.toastAction.disabled = true;
    try {
      await handler();
      if (sequence === toastSequence) hideToast();
    } catch (error) {
      console.warn("Mirage: 提示条操作失败", error);
      if (sequence === toastSequence) {
        els.toastAction.disabled = false;
        showToast("操作失败，请重试");
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Settings: open / close / data actions                               */
  /* ------------------------------------------------------------------ */

  function resetResetConfirm() {
    clearTimeout(resetConfirmTimer);
    resetConfirmTimer = null;
    els.resetSettings.classList.remove("is-confirming");
    els.resetLabel.textContent = "恢复默认";
  }

  function armResetConfirm() {
    els.resetSettings.classList.add("is-confirming");
    els.resetLabel.textContent = "再点一次确认";
    clearTimeout(resetConfirmTimer);
    resetConfirmTimer = setTimeout(resetResetConfirm, 3200);
  }

  /* ------------------------------------------------------------------ */
  /* Shortcut help panel (v0.15)                                         */
  /* ------------------------------------------------------------------ */

  function renderHelpContent() {
    if (!els.helpContent) return;
    const groups = [
      { title: "首页", items: core.SHORTCUT_HELP.focus },
      { title: "搜索框", items: core.SHORTCUT_HELP.search },
      { title: "场景与菜单", items: core.SHORTCUT_HELP.scenes }
    ];
    const fragment = document.createDocumentFragment();
    for (const group of groups) {
      fragment.append(makeEl("p", "help-heading", group.title));
      const list = makeEl("ul", "help-list");
      for (const item of group.items) {
        const row = makeEl("li", "help-item");
        const copy = makeEl("div", "help-item-copy");
        copy.append(makeEl("strong", "", item.label));
        if (item.note) copy.append(makeEl("small", "", item.note));
        const keys = makeEl("span", "shortcut-keys");
        for (const key of item.keys) {
          keys.append(makeEl("kbd", "", key));
        }
        row.append(copy, keys);
        list.append(row);
      }
      fragment.append(list);
    }
    els.helpContent.replaceChildren(fragment);
  }

  function openHelp(opener) {
    closeSuggestions();
    closeEngineMenu();
    if (!els.helpDialog) return;
    helpDialogOpener = opener || els.openHelp || null;
    renderHelpContent();
    if (!els.helpDialog.open) els.helpDialog.showModal();
    placeToast();
    if (els.openHelp) els.openHelp.setAttribute("aria-expanded", "true");
    requestAnimationFrame(() => {
      if (els.closeHelpDialog) els.closeHelpDialog.focus({ preventScroll: true });
    });
  }

  function closeHelp() {
    if (els.helpDialog && els.helpDialog.open) els.helpDialog.close();
  }

  function openSettings() {
    closeSuggestions();
    closeEngineMenu();
    resetResetConfirm();
    // Build the grid once on demand. Rebuilding would orphan active previews.
    if (!els.sceneOptions.childElementCount) renderStaticOptions();
    if (!els.settingsDialog.open) els.settingsDialog.showModal();
    placeToast();
    els.openSettings.setAttribute("aria-expanded", "true");
    syncControls();
  }

  function closeSettings() {
    if (els.settingsDialog.open) els.settingsDialog.close();
  }

  function exportSettings() {
    const payload = core.createExportPayload(settings);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const now = new Date();
    const pad = (value) => String(value).padStart(2, "0");
    const stamp =
      now.getFullYear() +
      pad(now.getMonth() + 1) +
      pad(now.getDate()) +
      "-" +
      pad(now.getHours()) +
      pad(now.getMinutes());
    const link = document.createElement("a");
    link.href = url;
    link.download = "mirage-settings-" + stamp + ".json";
    link.style.display = "none";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast("设置已导出（不含自定义背景）");
  }

  async function handleImportFile(file) {
    if (!file) return;
    if (file.size > 300 * 1024) {
      showToast("导入失败：设置文件过大");
      return;
    }
    let text;
    try {
      text = await file.text();
    } catch (error) {
      console.warn("Mirage: 读取导入文件失败", error);
      showToast("导入失败：无法读取文件");
      return;
    }
    const result = core.parseImportPayload(text);
    if (!result.ok) {
      showToast("导入失败：" + result.error);
      return;
    }

    const previous = core.normalizeSettings(settings);
    settings = result.settings;
    if (settings.backgroundMode === "custom" && !wallpapers.record) {
      settings.backgroundMode = "scene";
    }
    if (settings.backgroundMode === "custom-video" && !customVideo.record) {
      settings.backgroundMode = "scene";
    }
    applyState({ renderShortcuts: true });
    const saved = await persistNow();
    if (!saved) return;
    showToast("已导入设置", {
      actionLabel: "撤销",
      duration: 9000,
      onAction: async () => {
        settings = core.normalizeSettings(previous);
        if (settings.backgroundMode === "custom" && !wallpapers.record) {
          settings.backgroundMode = "scene";
        }
        if (settings.backgroundMode === "custom-video" && !customVideo.record) {
          settings.backgroundMode = "scene";
        }
        applyState({ renderShortcuts: true });
        await persistNow();
      }
    });
  }

  async function handleResetClick() {
    if (!els.resetSettings.classList.contains("is-confirming")) {
      armResetConfirm();
      return;
    }
    resetResetConfirm();

    const previousSettings = core.normalizeSettings(settings);
    const previousRecord = wallpapers.record;
    const previousVideoRecord = customVideo.record;
    try {
      if (previousRecord) await mediaDelete(WALLPAPER_ID);
      if (previousVideoRecord) await mediaDelete(VIDEO_WALLPAPER_ID);
    } catch (error) {
      console.warn("Mirage: 重置时清除背景失败", error);
      showToast("重置失败：无法清除本地背景");
      return;
    }

    if (previousRecord) {
      wallpapers.record = null;
      revokeWallpaperUrl();
      els.wallpaperImage.removeAttribute("src");
      els.wallpaperImage.classList.remove("is-loaded");
    }
    if (previousVideoRecord) {
      customVideo.record = null;
      revokeCustomVideoUrl();
    }
    settings = core.normalizeSettings(null);
    applyState({ renderShortcuts: true });
    const saved = await persistNow();
    if (!saved) return;

    showToast("已恢复默认设置", {
      actionLabel: "撤销",
      duration: 9000,
      onAction: async () => {
        try {
          if (previousRecord) {
            await mediaPut(previousRecord);
            wallpapers.record = previousRecord;
          }
          if (previousVideoRecord) {
            await mediaPut(previousVideoRecord);
            customVideo.record = previousVideoRecord;
          }
          settings = core.normalizeSettings(previousSettings);
          if (settings.backgroundMode === "custom" && !wallpapers.record) {
            settings.backgroundMode = "scene";
          }
          if (settings.backgroundMode === "custom-video" && !customVideo.record) {
            settings.backgroundMode = "scene";
          }
          applyState({ renderShortcuts: true });
          await persistNow();
        } catch (error) {
          console.warn("Mirage: 撤销重置失败", error);
          showToast("撤销失败，请重试");
        }
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Event wiring                                                        */
  /* ------------------------------------------------------------------ */

  function bindEvents() {
    // Search
    els.searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      handleSearch();
    });
    els.searchForm.addEventListener("animationend", () => {
      els.searchForm.classList.remove("is-shaking");
    });
    els.query.addEventListener("input", () => {
      if (!queryComposing) refreshSuggestions();
    });
    els.query.addEventListener("compositionstart", () => {
      queryComposing = true;
      closeSuggestions();
    });
    els.query.addEventListener("compositionend", () => {
      queryComposing = false;
      refreshSuggestions();
    });
    els.query.addEventListener("focus", refreshSuggestions);
    els.query.addEventListener("blur", () => {
      window.setTimeout(() => {
        if (document.activeElement !== els.query) closeSuggestions();
      }, 0);
    });
    els.query.addEventListener("keydown", (event) => {
      if (event.isComposing || event.keyCode === 229) return;
      if (suggestionsOpen) {
        if (event.key === "ArrowDown") {
          event.preventDefault();
          moveSuggestion(1);
          return;
        }
        if (event.key === "ArrowUp") {
          event.preventDefault();
          moveSuggestion(-1);
          return;
        }
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          closeSuggestions();
          return;
        }
        if (event.key === "Tab") {
          closeSuggestions();
          return;
        }
      }
      if (event.key === "Escape" && !engineMenuOpen) {
        if (els.query.value) {
          els.query.value = "";
          closeSuggestions();
          event.preventDefault();
        } else {
          els.query.blur();
        }
      }
    });

    // Engine menu
    els.engineButton.addEventListener("click", () => {
      if (engineMenuOpen) closeEngineMenu();
      else openEngineMenu("selected");
    });
    els.engineButton.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        openEngineMenu("selected");
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        openEngineMenu("last");
      }
    });
    els.engineMenu.addEventListener("keydown", (event) => {
      const items = Array.from(
        els.engineMenu.querySelectorAll(".engine-menu-item")
      );
      if (!items.length) return;
      const current = items.indexOf(document.activeElement);
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeEngineMenu({ focusTrigger: true });
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        items[(current + 1) % items.length].focus();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        items[(current - 1 + items.length) % items.length].focus();
      } else if (event.key === "Home") {
        event.preventDefault();
        items[0].focus();
      } else if (event.key === "End") {
        event.preventDefault();
        items[items.length - 1].focus();
      } else if (event.key === "Tab") {
        closeEngineMenu();
      }
    });
    document.addEventListener("pointerdown", (event) => {
      const target = event.target;
      if (
        suggestionsOpen &&
        target !== els.query &&
        !els.searchSuggestions.contains(target)
      ) {
        closeSuggestions();
      }
      if (!engineMenuOpen) return;
      if (els.engineMenu.contains(target) || els.engineButton.contains(target)) {
        return;
      }
      closeEngineMenu();
    });
    document.addEventListener("focusin", (event) => {
      if (!engineMenuOpen) return;
      const target = event.target;
      if (els.engineMenu.contains(target) || els.engineButton.contains(target)) {
        return;
      }
      closeEngineMenu();
    });

    // Global keyboard shortcuts
    document.addEventListener("keydown", (event) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (event.key === "Escape" && engineMenuOpen) {
        closeEngineMenu({ focusTrigger: true });
        return;
      }
      if (event.key === "Escape" && suggestionsOpen) {
        closeSuggestions();
        return;
      }
      if (
        event.key === "/" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !document.querySelector("dialog[open]") &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault();
        els.query.focus({ preventScroll: true });
        return;
      }
      if (
        event.key === "?" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !document.querySelector("dialog[open]") &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault();
        openHelp(els.openHelp);
        return;
      }
      if (
        settings.shortcutKeys &&
        settings.showShortcuts &&
        /^[1-9]$/.test(event.key) &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !event.shiftKey &&
        !event.defaultPrevented &&
        !document.querySelector("dialog[open]") &&
        !isEditableTarget(event.target) &&
        !engineMenuOpen
      ) {
        const index = Number(event.key) - 1;
        const shortcut = settings.shortcuts[index];
        if (shortcut) {
          event.preventDefault();
          window.location.assign(shortcut.url);
        }
      }
    });

    // Shortcut tools
    els.shortcuts.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const tool = target.closest(".shortcut-tool");
      if (!tool) return;
      const slot = tool.closest(".shortcut-slot");
      if (!slot || !slot.dataset.id) return;
      const id = slot.dataset.id;
      if (tool.dataset.action === "edit") {
        const shortcut = settings.shortcuts.find((item) => item.id === id);
        if (shortcut) openShortcutDialog(shortcut);
      } else if (tool.dataset.action === "delete") {
        void deleteShortcut(id);
      }
    });

    // Notes
    if (els.notesForm) {
      els.notesForm.addEventListener("submit", (event) => {
        event.preventDefault();
        if (addNote(els.notesInput.value)) {
          els.notesInput.value = "";
        }
        els.notesInput.focus({ preventScroll: true });
      });
    }
    if (els.notesList) {
      els.notesList.addEventListener("click", (event) => {
        const target = event.target;
        if (!(target instanceof Element)) return;
        const item = target.closest(".note-item");
        if (!item || !item.dataset.id) return;
        if (target.closest(".note-toggle")) {
          toggleNote(item.dataset.id);
        } else if (target.closest(".note-remove")) {
          removeNote(item.dataset.id);
        }
      });
    }
    if (els.notesClearDone) {
      els.notesClearDone.addEventListener("click", clearDoneNotes);
    }

    // Shortcut dialog
    els.shortcutForm.addEventListener("submit", (event) => {
      void handleShortcutSubmit(event);
    });
    els.shortcutUrl.addEventListener("input", () => setShortcutError(""));
    els.closeShortcutDialog.addEventListener("click", closeShortcutDialog);
    els.shortcutCancel.addEventListener("click", closeShortcutDialog);
    els.shortcutDialog.addEventListener("close", () => {
      editingShortcutId = null;
      setShortcutError("");
      placeToast();
    });
    els.shortcutDialog.addEventListener("click", (event) => {
      if (event.target === els.shortcutDialog) closeShortcutDialog();
    });

    // Settings sheet
    els.openSettings.addEventListener("click", openSettings);
    els.sceneSwitch.addEventListener("click", cycleScene);
    els.closeSettings.addEventListener("click", closeSettings);
    els.settingsDialog.addEventListener("close", () => {
      els.openSettings.setAttribute("aria-expanded", "false");
      resetResetConfirm();
      placeToast();
      stopPreview();
    });
    els.settingsDialog.addEventListener("click", (event) => {
      if (event.target === els.settingsDialog) closeSettings();
    });
    els.settingsDialog.addEventListener("pointerdown", (event) => {
      if (
        resetConfirmTimer &&
        event.target instanceof Node &&
        !els.resetSettings.contains(event.target)
      ) {
        resetResetConfirm();
      }
    });

    $("settings-nav").addEventListener("click", event => {
      const button = event.target.closest("[data-view]");
      if (!button || button.getAttribute("aria-pressed") === "true") return;
      stopPreview();
      for (const tab of $("settings-nav").children) {
        tab.setAttribute("aria-pressed", String(tab === button));
      }
      $("scene-heading").textContent = button.dataset.view === "wallpapers" ? "背景画廊" : button.textContent.trim();
      for (const section of els.settingsDialog.querySelectorAll("[data-section]")) {
        section.hidden = section.dataset.section !== button.dataset.view;
      }
      els.settingsDialog.querySelector(".sheet-body").scrollTop = 0;
    });

    els.sceneFilters.addEventListener("click", event => {
      const button = event.target.closest("[data-filter]");
      if (!button) return;
      stopPreview();
      galleryFilter = button.dataset.filter;
      updateGallery();
    });

    // Scene / engine radio groups
    els.sceneOptions.addEventListener("change", (event) => {
      const target = event.target;
      if (
        target instanceof HTMLInputElement &&
        target.name === "scene-option"
      ) {
        applyScene(target.value);
      }
    });
    els.engineOptions.addEventListener("change", (event) => {
      const target = event.target;
      if (
        target instanceof HTMLInputElement &&
        target.name === "engine-option"
      ) {
        setEngine(target.value);
      }
    });

    // Sliders
    els.glassBlur.addEventListener("input", () => {
      const value = Number(els.glassBlur.value);
      settings.glassBlur = value;
      document.documentElement.style.setProperty(
        "--glass-blur",
        value + "px"
      );
      paintRange(els.glassBlur, els.glassBlurValue, value, " px");
      scheduleSave();
    });
    els.glassBlur.addEventListener("change", () => {
      void persistNow();
    });
    els.sceneDim.addEventListener("input", () => {
      const value = Number(els.sceneDim.value);
      settings.sceneDim = value;
      document.documentElement.style.setProperty(
        "--scene-dim",
        String(value / 100)
      );
      paintRange(els.sceneDim, els.sceneDimValue, value, "%");
      scheduleSave();
    });
    els.sceneDim.addEventListener("change", () => {
      void persistNow();
    });

    // Boolean preferences
    els.toggleMotion.addEventListener("change", () => {
      settings.motion = els.toggleMotion.checked;
      document.documentElement.dataset.motion = settings.motion
        ? "on"
        : "off";
      syncAnimeFx();
      void persistNow();
    });
    if (els.toggleSmooth) {
      els.toggleSmooth.addEventListener("change", () => {
        settings.smoothMode = els.toggleSmooth.checked;
        applySmoothMode();
        void persistNow();
      });
    }
    els.toggleClock.addEventListener("change", () => {
      settings.showClock = els.toggleClock.checked;
      els.clockBlock.hidden = !settings.showClock;
      updateClock();
      void persistNow();
    });
    els.toggle24h.addEventListener("change", () => {
      settings.use24Hour = els.toggle24h.checked;
      updateClock();
      void persistNow();
    });
    els.toggleShortcuts.addEventListener("change", () => {
      settings.showShortcuts = els.toggleShortcuts.checked;
      els.shortcutsSection.hidden = !settings.showShortcuts;
      void persistNow();
    });
    els.toggleQuote.addEventListener("change", () => {
      settings.showQuote = els.toggleQuote.checked;
      els.quoteBlock.hidden = !settings.showQuote;
      void persistNow();
    });
    els.toggleSuggestions.addEventListener("change", () => {
      settings.searchSuggestions = els.toggleSuggestions.checked;
      updateHistoryClearButton();
      if (settings.searchSuggestions) refreshSuggestions();
      else closeSuggestions();
      void persistNow();
    });
    els.togglePrefixes.addEventListener("change", () => {
      settings.searchPrefixes = els.togglePrefixes.checked;
      refreshSuggestions();
      void persistNow();
    });
    els.toggleLunar.addEventListener("change", () => {
      settings.showLunar = els.toggleLunar.checked;
      syncLunarVisibility();
      void persistNow();
    });
    els.toggleNotes.addEventListener("change", () => {
      settings.showNotes = els.toggleNotes.checked;
      renderNotes();
      void persistNow();
    });
    els.toggleRotate.addEventListener("change", () => {
      settings.rotateWallpaper = els.toggleRotate.checked;
      syncRotation();
      void persistNow();
    });
    if (els.rotateInterval) {
      els.rotateInterval.addEventListener("change", () => {
        const value = Number(els.rotateInterval.value);
        if (core.SETTINGS_VERSION && Number.isFinite(value)) {
          settings.rotateInterval = value;
          syncRotation();
          void persistNow();
        }
      });
    }
    els.toggleShortcutKeys.addEventListener("change", () => {
      settings.shortcutKeys = els.toggleShortcutKeys.checked;
      renderShortcuts();
      void persistNow();
    });
    els.clearSearchHistory.addEventListener("click", () => {
      void clearHistory();
    });
    els.quoteRefresh.addEventListener("click", shuffleQuote);

    // v0.15: background veil slider
    if (els.sceneVeil) {
      els.sceneVeil.addEventListener("input", () => {
        const value = Number(els.sceneVeil.value);
        settings.sceneVeil = value;
        document.documentElement.dataset.sceneVeil = String(value);
        document.documentElement.style.setProperty("--scene-veil", String(value / 100));
        document.documentElement.style.setProperty(
          "--scene-veil-alpha",
          String(Math.min(1.2, value / 50))
        );
        paintRange(els.sceneVeil, els.sceneVeilValue, value, "%");
        scheduleSave();
      });
      els.sceneVeil.addEventListener("change", () => {
        void persistNow();
      });
    }

    // v0.15: clock seconds
    if (els.toggleSeconds) {
      els.toggleSeconds.addEventListener("change", () => {
        settings.showSeconds = els.toggleSeconds.checked;
        document.documentElement.dataset.showSeconds = settings.showSeconds ? "on" : "off";
        if (els.clockSeconds) els.clockSeconds.hidden = !settings.showSeconds;
        updateClock();
        scheduleClock();
        void persistNow();
      });
    }

    // v0.15: favourite scenes
    if (els.toggleRotateFavorites) {
      els.toggleRotateFavorites.addEventListener("change", () => {
        settings.rotateFavoritesOnly = els.toggleRotateFavorites.checked;
        updateFavoritesUI();
        syncRotation();
        void persistNow();
      });
    }

    // v0.15: custom video background
    if (els.customVideoUpload) {
      els.customVideoUpload.addEventListener("click", () => {
        els.customVideoInput.value = "";
        els.customVideoInput.click();
      });
      els.customVideoInput.addEventListener("change", () => {
        const file = els.customVideoInput.files && els.customVideoInput.files[0];
        void handleCustomVideoFile(file);
      });
      els.customVideoUse.addEventListener("click", () => {
        void useCustomVideo();
      });
      els.customVideoRemove.addEventListener("click", () => {
        void removeCustomVideo();
      });
    }

    // v0.15: shortcut help panel
    if (els.openHelp) {
      els.openHelp.addEventListener("click", () => openHelp(els.openHelp));
    }
    if (els.openHelpFromSettings) {
      els.openHelpFromSettings.addEventListener("click", () => openHelp(els.openHelpFromSettings));
    }
    if (els.helpDialog) {
      els.closeHelpDialog.addEventListener("click", closeHelp);
      els.helpDialog.addEventListener("click", (event) => {
        if (event.target === els.helpDialog) closeHelp();
      });
      els.helpDialog.addEventListener("close", () => {
        if (els.openHelp) els.openHelp.setAttribute("aria-expanded", "false");
        placeToast();
      });
    }

    // Wallpaper controls
    els.wallpaperUpload.addEventListener("click", () => {
      els.wallpaperInput.value = "";
      els.wallpaperInput.click();
    });
    els.wallpaperInput.addEventListener("change", () => {
      const file = els.wallpaperInput.files && els.wallpaperInput.files[0];
      void handleWallpaperFile(file);
    });
    els.wallpaperUse.addEventListener("click", () => {
      void useCustomWallpaper();
    });
    els.wallpaperRemove.addEventListener("click", () => {
      void removeCustomWallpaper();
    });
    els.wallpaperImage.addEventListener("load", () => {
      if (document.body.classList.contains("has-custom")) {
        els.wallpaperImage.classList.add("is-loaded");
      }
    });
    els.wallpaperImage.addEventListener("error", () => {
      if (
        !document.body.classList.contains("has-custom") ||
        settings.backgroundMode !== "custom"
      ) {
        return;
      }
      console.warn("Mirage: 自定义背景图片加载失败");
      settings.backgroundMode = "scene";
      applyState();
      void persistNow().then(() => {
        showToast("背景图片无法读取，已切回场景");
      });
    });

    // Data controls
    els.exportSettings.addEventListener("click", exportSettings);
    els.importSettings.addEventListener("click", () => {
      els.importInput.value = "";
      els.importInput.click();
    });
    els.importInput.addEventListener("change", () => {
      const file = els.importInput.files && els.importInput.files[0];
      els.importInput.value = "";
      void handleImportFile(file);
    });
    els.resetSettings.addEventListener("click", () => {
      void handleResetClick();
    });

    // Toast action
    els.toastAction.addEventListener("click", () => {
      void handleToastAction();
    });

    // Use the poster under the animated details until the video has a frame.
    // On failure the same effects keep running over the still artwork.
    if (els.wallpaperVideo) {
      // Use explicit play/pause so loading a new source respects motion settings.
      els.wallpaperVideo.autoplay = false;
      reducedMotion.addEventListener("change", syncAnimeFx);
      els.wallpaperVideo.addEventListener("loadeddata", handleVideoReady);
      els.wallpaperVideo.addEventListener("canplay", handleVideoReady);
      els.wallpaperVideo.addEventListener("playing", handleVideoReady);
      els.wallpaperVideo.addEventListener("error", handleVideoError);
    }

    // Lifecycle
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (saveTimer) {
          clearTimeout(saveTimer);
          saveTimer = null;
          void persistNow();
        }
      } else {
        updateClock();
        scheduleClock();
        if (settings.rotateWallpaper) {
          if (!rotateTimer) scheduleRotation();
        }
      }
      // Video wallpapers: pause while hidden, resume (or stay on poster)
      // when the page is visible again.
      syncAnimeFx();
    });
    window.addEventListener("pagehide", () => {
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
        try {
          void writeStored(JSON.parse(JSON.stringify(settings)));
        } catch {
          // Best-effort flush; ignore failures while the page is unloading.
        }
      }
      hideToast();
    });
    window.addEventListener("pageshow", () => {
      updateClock();
      scheduleClock();
      syncAnimeFx();
      if (!document.querySelector("dialog[open]")) {
        requestAnimationFrame(() => {
          if (!document.querySelector("dialog[open]")) {
            els.query.focus({ preventScroll: true });
          }
        });
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */

  function preloadNextScenePhoto() {
    const keys = sceneCycleKeys();
    const index = keys.indexOf(settings.scene);
    const nextKey = keys[(index + 1) % keys.length];
    prefetchedPhoto = loadSceneImage(nextKey);
  }

  function scheduleIdle(callback) {
    if (typeof requestIdleCallback === "function") {
      requestIdleCallback(callback, { timeout: 800 });
    } else {
      setTimeout(callback, 60);
    }
  }

  function markFirstPaint() {
    const root = document.documentElement;
    root.dataset.showShortcuts = settings.showShortcuts ? "on" : "off";
    root.dataset.showNotes = settings.showNotes ? "on" : "off";
    root.dataset.showSeconds = settings.showSeconds ? "on" : "off";
    root.dataset.subject = core.isSubjectScene(settings.scene) ? "on" : "off";
    applySmoothMode();
  }

  async function init() {
    animeFxApi = animeApi || null;
    animeFx = animeFxApi ? animeFxApi.createAnimeFx(els.animeCanvas) : null;
    renderEngineMenu();
    renderQuote();
    bindEvents();
    subscribeStorage();

    // Paint immediately with the last synced settings (mirrored into
    // localStorage on every write) instead of waiting on chrome.storage.
    const cached = readSyncCache();
    settings = core.normalizeSettings(cached);
    markFirstPaint();
    applyState({ deferShortcuts: true });
    updateClock();
    scheduleClock();
    renderNotes();

    try {
      const raw = await readStored();
      settings = core.normalizeSettings(raw);
      writeSyncCache(settings);
    } catch (error) {
      console.warn("Mirage: 初始化设置失败，使用默认值", error);
      settings = core.normalizeSettings(null);
    }

    await Promise.all([
      loadWallpaperRecord(),
      loadCustomVideoRecord(),
      loadSearchHistory(),
      readNotes().then((list) => {
        notes = list;
      })
    ]);

    // A synced setting can reference media that exists only on another device.
    // Fall back locally without resetting the original device's selection.
    if (settings.backgroundMode === "custom" && !wallpapers.record) {
      settings.backgroundMode = "scene";
    }
    if (settings.backgroundMode === "custom-video" && !customVideo.record) {
      settings.backgroundMode = "scene";
    }

    applyState({ renderShortcuts: true });
    updateClock();
    scheduleClock();
    renderNotes();
    requestAnimationFrame(() => els.query.focus({ preventScroll: true }));
  }

  void init();
})();
