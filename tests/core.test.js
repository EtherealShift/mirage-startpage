"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const core = require("../lib/core.js");
const suggest = require("../lib/suggest.js");

test("defaults use Bing, the winter lake backdrop and four starter shortcuts", () => {
  const settings = core.normalizeSettings(null);
  assert.equal(settings.engine, "bing");
  assert.equal(settings.engine, core.DEFAULT_SETTINGS.engine);
  assert.equal(settings.scene, "winter");
  assert.equal(settings.version, 5);
  assert.equal(core.SETTINGS_VERSION, 5);
  assert.equal(core.SCENES.winter.name, "雪湖");
  assert.equal(core.SCENES.winter.image, "assets/wallpapers/winter-lake.webp");
  assert.match(core.SCENES.winter.preview, /winter-lake-thumb\.webp/);
  assert.equal(Object.keys(core.SCENES).length, 23);
  assert.equal(settings.glassBlur, 20);
  assert.equal(settings.sceneVeil, core.DEFAULT_SCENE_VEIL);
  assert.equal(settings.showQuote, true);
  assert.equal(settings.searchSuggestions, true);
  assert.equal(settings.shortcuts.length, 4);
  assert.equal(settings.shortcuts[0].title, "GitHub");
  assert.equal(core.ENGINES.bing.name, "Bing");
});

test("random quote collection is complete, unique and correctly shaped", () => {
  const { QUOTES, QUOTE_KINDS } = require("../lib/quotes.js");
  assert.equal(QUOTES.length, 200, `expected 200 quotes, got ${QUOTES.length}`);
  assert.deepEqual(QUOTE_KINDS, ["诗词", "古文", "格言"]);
  assert.equal(new Set(QUOTES.map((quote) => quote.id)).size, QUOTES.length);
  assert.equal(new Set(QUOTES.map((quote) => quote.text)).size, QUOTES.length);

  const counts = { 诗词: 0, 古文: 0, 格言: 0 };
  for (const quote of QUOTES) {
    assert.match(quote.id, /^[a-z0-9-]+$/);
    assert.ok(QUOTE_KINDS.includes(quote.kind), `bad kind: ${quote.kind}`);
    counts[quote.kind] += 1;
    assert.ok(quote.text.trim().length >= 8, `short text: ${quote.id}`);
    assert.ok(quote.text.length <= 64, `overlong text: ${quote.id}`);
    assert.equal(quote.text, quote.text.trim());
    assert.ok(!/[\r\n]/.test(quote.text), `newline in ${quote.id}`);
    assert.ok(quote.source.trim().length > 0, `missing source: ${quote.id}`);
    assert.equal(typeof quote.author, "string");
    assert.ok(quote.dynasty.trim().length > 0, `missing dynasty: ${quote.id}`);
  }
  for (const kind of QUOTE_KINDS) {
    assert.ok(counts[kind] >= 15, `too few ${kind}: ${counts[kind]}`);
  }
  assert.deepEqual(counts, { 诗词: 131, 古文: 30, 格言: 39 });
});

test("pickRandomQuote excludes the previous line and can filter by kind", () => {
  const first = core.pickRandomQuote({ random: () => 0 });
  assert.equal(first, core.QUOTES[0]);
  for (const value of [0, 0.25, 0.5, 0.999999]) {
    const next = core.pickRandomQuote({ excludeId: first.id, random: () => value });
    assert.notEqual(next.id, first.id);
  }
  const last = core.pickRandomQuote({ random: () => 1 });
  assert.equal(last, core.QUOTES[core.QUOTES.length - 1]);
  const poem = core.pickRandomQuote({ kind: "诗词", random: () => 0 });
  assert.equal(poem.kind, "诗词");
  const prose = core.pickRandomQuote({ kind: "古文", random: () => 0.5 });
  assert.equal(prose.kind, "古文");
  assert.ok(core.pickRandomQuote({ kind: "未知", random: () => 0 }));
});

test("quote attribution formats authors and anonymous classics", () => {
  const yueren = core.QUOTES.find((quote) => quote.id === "yuerenge");
  assert.equal(core.formatQuoteSource(yueren), "先秦 · 佚名《越人歌》");
  const lunyu = core.QUOTES.find((quote) => quote.id === "lunyu-xueer");
  assert.equal(core.formatQuoteSource(lunyu), "先秦 · 《论语·学而》");
  assert.equal(core.formatQuoteSource(null), "");
});

test("showQuote is normalized like the other display preferences", () => {
  assert.equal(core.normalizeSettings({ showQuote: false }).showQuote, false);
  assert.equal(core.normalizeSettings({ showQuote: "no" }).showQuote, true);
  assert.equal(core.normalizeSettings({ searchSuggestions: false }).searchSuggestions, false);
  assert.equal(core.normalizeSettings({ searchSuggestions: "no" }).searchSuggestions, true);
});

test("normalizeUrl accepts bare domains and http(s), rejects unsafe schemes", () => {
  assert.equal(core.normalizeUrl("github.com"), "https://github.com/");
  assert.equal(core.normalizeUrl("  example.com/docs?q=1#top "), "https://example.com/docs?q=1#top");
  assert.equal(core.normalizeUrl("http://example.com/a"), "http://example.com/a");
  assert.equal(core.normalizeUrl("//example.com/x"), "https://example.com/x");
  assert.equal(core.normalizeUrl("localhost:3000"), "https://localhost:3000/");
  assert.equal(core.normalizeUrl("[::1]:5173"), "https://[::1]:5173/");
  for (const bad of [
    "",
    "   ",
    "javascript:alert(1)",
    "data:text/html,hi",
    "ftp://example.com",
    "mailto:hi@example.com",
    "https://user:pass@example.com",
    "http://",
    null,
    42
  ]) {
    assert.equal(core.normalizeUrl(bad), null, `should reject ${String(bad)}`);
  }
});

test("normalizeShortcut derives a title and enforces length limits", () => {
  const shortcut = core.normalizeShortcut({
    id: "bad id!",
    title: "   ",
    url: "www.example.com"
  });
  assert.equal(shortcut.url, "https://www.example.com/");
  assert.equal(shortcut.title, "example.com");
  assert.ok(shortcut.id);
  assert.notEqual(shortcut.id, "bad id!");

  const long = core.normalizeShortcut({
    title: "一二三四五六七八九十一二三四五六七八九十一二三四五六七八九十",
    url: "https://example.com"
  });
  assert.equal(Array.from(long.title).length, core.LIMITS.maxTitleLength);
  assert.equal(core.normalizeShortcut({ url: "javascript:alert(1)" }), null);
});

test("normalizeSettings clamps numbers, drops unknown options and bad shortcuts", () => {
  const settings = core.normalizeSettings({
    engine: "unknown",
    scene: "unknown",
    backgroundMode: "other",
    showClock: "no",
    glassBlur: 999,
    sceneDim: -12,
    shortcuts: [
      { id: "a", title: "A", url: "example.com" },
      { id: "a", title: "Duplicate id", url: "example.org" },
      { title: "Dup url", url: "https://example.com" },
      { title: "Bad", url: "javascript:alert(1)" },
      null
    ]
  });
  assert.equal(settings.engine, "bing");
  assert.equal(settings.scene, "winter");
  assert.equal(settings.backgroundMode, "scene");
  assert.equal(settings.showClock, true);
  assert.equal(settings.glassBlur, core.LIMITS.maxBlur);
  assert.equal(settings.sceneDim, core.LIMITS.minDim);
  assert.equal(settings.shortcuts.length, 2);
  assert.equal(settings.shortcuts[0].url, "https://example.com/");
  assert.equal(settings.shortcuts[1].url, "https://example.org/");
  assert.notEqual(settings.shortcuts[0].id, settings.shortcuts[1].id);
});

test("v1 aurora defaults migrate to snow lake, later aurora choices stay", () => {
  const migrated = core.normalizeSettings({ version: 1, scene: "aurora" });
  assert.equal(migrated.scene, "winter");
  assert.equal(migrated.version, 5);
  assert.equal(core.normalizeSettings({ version: 1, scene: "dawn" }).scene, "dawn");
  assert.equal(core.normalizeSettings({ version: 2, scene: "aurora" }).scene, "aurora");
  assert.equal(core.normalizeSettings({ scene: "aurora" }).scene, "aurora");
});

test("five photo presets, eight anime scenes, three live wallpapers and four gradients are available", () => {
  assert.deepEqual(Object.keys(core.SCENES), [
    "winter",
    "forest",
    "mist",
    "fjord",
    "meadow",
    "starfall",
    "aurora-live",
    "neon-rain",
    "aurora",
    "dawn",
    "tide",
    "dusk",
    "anime-hills",
    "anime-coast",
    "anime-night",
    "anime-sky",
    "jiangnan",
    "palace-snow",
    "forest-shrine",
    "magnolia-court",
    "anime-girl",
    "anime-girl2",
    "suimo"
  ]);
  const entries = Object.entries(core.SCENES);
  // 「岁末」 (v0.15.1) runs the Canvas fx pipeline but sits in its own 「中式」 group.
  const groups = entries.reduce((acc, [key]) => {
    const group = core.getSceneGroup(key);
    acc[group] = (acc[group] || 0) + 1;
    return acc;
  }, {});
  assert.deepEqual(groups, { photos: 5, anime: 10, chinese: 1, live: 3, gradients: 4 });
  const photos = entries.filter(([key]) => core.getSceneGroup(key) === "photos");
  const anime = entries.filter(([key]) => core.getSceneGroup(key) === "anime");
  const chinese = entries.filter(([key]) => core.getSceneGroup(key) === "chinese");
  const live = entries.filter(([, scene]) => Boolean(scene.live));
  const gradients = entries.filter(([, scene]) => !scene.image && !scene.live);
  assert.equal(photos.length, 5);
  assert.equal(anime.length, 10);
  assert.equal(chinese.length, 1);
  assert.equal(live.length, 3);
  assert.equal(gradients.length, 4);
  // The chinese scene is 「岁末」: still + reserved video + its own fx, and it
  // keeps the Canvas type so the shared fx + video layers work.
  const suimo = core.SCENES.suimo;
  assert.equal(suimo.name, "岁末");
  assert.equal(suimo.group, "chinese");
  assert.equal(core.getSceneType("suimo"), "anime");
  assert.equal(core.getSceneVideo("suimo"), "assets/wallpapers/suimo.mp4");
  assert.equal(core.DEFAULT_SETTINGS.scene, "winter");
  assert.equal(core.normalizeSettings({ scene: "anime-coast" }).scene, "anime-coast");
  assert.deepEqual(live.map(([key]) => key), ["starfall", "aurora-live", "neon-rain"]);
  assert.deepEqual(live.map(([, scene]) => scene.live), ["starfall", "aurora-live", "neon-rain"]);
  for (const [key, scene] of live) {
    assert.ok(scene.name.trim().length > 0, `missing live name: ${key}`);
    assert.equal(scene.image, undefined, `live scene should not ship a still image: ${key}`);
    assert.match(scene.preview, /gradient/);
    assert.equal(core.getSceneType(key), "live");
    assert.equal(core.normalizeSettings({ scene: key }).scene, key);
  }
  assert.equal(core.getSceneType("winter"), "photo");
  assert.equal(core.getSceneType("aurora"), "gradient");
  for (const [key, scene] of photos) {
    assert.ok(scene.name.trim().length > 0, `missing name: ${key}`);
    assert.equal(scene.anime, undefined, `photo preset should not declare anime fx: ${key}`);
    assert.equal(core.getSceneGroup(key), "photos");
    const imagePath = path.join(__dirname, "..", scene.image);
    assert.ok(fs.existsSync(imagePath), `missing image: ${scene.image}`);
    assert.ok(fs.statSync(imagePath).size > 80 * 1024, `image too small: ${key}`);
    const preview = /url\("([^"]+)"\)/.exec(scene.preview);
    assert.ok(preview, `bad preview: ${key}`);
    assert.ok(preview[1].endsWith("-thumb.webp"), `bad thumbnail path: ${key}`);
    assert.ok(fs.existsSync(path.join(__dirname, "..", preview[1])), `missing thumbnail: ${key}`);
    assert.equal(core.normalizeSettings({ scene: key }).scene, key);
    assert.equal(core.getSceneType(key), "photo");
  }
  for (const [key, scene] of anime) {
    // Earlier anime scenes use two-character names (樱丘/汐岸/星湖); 玉兰庭 is
    // three characters. Both must be pure Chinese, 2-4 characters.
    const nameLength = Array.from(scene.name).length;
    assert.ok(nameLength >= 2 && nameLength <= 4, `anime scene name length out of range: ${key}`);
    assert.ok(/^[\u4e00-\u9fff]{2,4}$/.test(scene.name), `anime scene name is not pure Chinese: ${key}`);
    assert.equal(core.getSceneType(key), "anime");
    assert.equal(core.getSceneGroup(key), "anime");
    assert.equal(scene.group, "anime");
    assert.ok(
      [
        "hills",
        "coast",
        "night",
        "magnolia",
        "sky",
        "jiangnan",
        "palace",
        "shrine",
        "butterfly",
        "butterfly-night"
      ].includes(scene.anime),
      `bad anime fx key: ${key}`
    );
    assert.ok(fs.existsSync(path.join(__dirname, "..", scene.image)), `missing anime image: ${scene.image}`);
    const preview = /url\("([^"]+)"\)/.exec(scene.preview);
    assert.ok(preview && preview[1].endsWith("-thumb.webp"), `bad anime thumbnail path: ${key}`);
    assert.ok(fs.existsSync(path.join(__dirname, "..", preview[1])), `missing anime thumbnail: ${key}`);
    assert.equal(core.normalizeSettings({ scene: key }).scene, key);
  }
  assert.deepEqual(anime.map(([key]) => key), [
    "anime-hills",
    "anime-coast",
    "anime-night",
    "anime-sky",
    "jiangnan",
    "palace-snow",
    "forest-shrine",
    "magnolia-court",
    "anime-girl",
    "anime-girl2"
  ]);
  assert.deepEqual(anime.map(([, scene]) => scene.anime), [
    "hills",
    "coast",
    "night",
    "sky",
    "jiangnan",
    "palace",
    "shrine",
    "magnolia",
    "butterfly",
    "butterfly-night"
  ]);
  for (const [key] of live) {
    assert.equal(core.getSceneGroup(key), "live");
  }
  for (const [key] of gradients) {
    assert.equal(core.getSceneGroup(key), "gradients");
  }
  // Old scene ids keep working after the anime group was added.
  for (const key of ["winter", "forest", "mist", "fjord", "meadow", "starfall", "aurora-live", "neon-rain", "aurora", "dawn", "tide", "dusk"]) {
    assert.equal(core.normalizeSettings({ scene: key }).scene, key);
    assert.ok(Array.isArray(core.SCENES[key].name) === false && core.SCENES[key].name.length > 0);
  }
  for (const [key, scene] of gradients) {
    assert.equal(scene.image, undefined, `gradient should not have image: ${key}`);
    assert.equal(scene.live, undefined, `gradient should not have live renderer: ${key}`);
    assert.match(scene.preview, /gradient/);
    assert.equal(core.getSceneType(key), "gradient");
  }
});

test("shortcut list accepts empty and caps at the limit", () => {
  assert.deepEqual(core.normalizeSettings({ shortcuts: [] }).shortcuts, []);
  const many = Array.from({ length: 30 }, (_, index) => ({
    title: "Site " + index,
    url: "https://example.com/" + index
  }));
  const settings = core.normalizeSettings({ shortcuts: many });
  assert.equal(settings.shortcuts.length, core.LIMITS.maxShortcuts);
});

test("resolveQuery searches with Bing by default", () => {
  assert.equal(core.resolveQuery("  "), null);
  assert.equal(
    core.resolveQuery("毛玻璃 设计"),
    "https://www.bing.com/search?q=" + encodeURIComponent("毛玻璃 设计")
  );
  assert.equal(
    core.resolveQuery("chrome extension", "google"),
    "https://www.google.com/search?q=chrome%20extension"
  );
  assert.equal(core.resolveQuery("x", "not-an-engine").startsWith("https://www.bing.com/"), true);
});

test("resolveQuery treats clear URLs and hosts as navigation", () => {
  assert.equal(core.navigationTarget("example.com"), "https://example.com/");
  assert.equal(core.navigationTarget("https://example.com/docs"), "https://example.com/docs");
  assert.equal(core.navigationTarget("毛玻璃 设计"), null);
  assert.equal(core.navigationTarget(""), null);
  assert.equal(core.resolveQuery("example.com"), "https://example.com/");
  assert.equal(core.resolveQuery("example.com/a?b=1"), "https://example.com/a?b=1");
  assert.equal(core.resolveQuery("http://example.com/x"), "http://example.com/x");
  assert.equal(core.resolveQuery("localhost:3000"), "https://localhost:3000/");
  assert.equal(core.resolveQuery("https://example.com/docs"), "https://example.com/docs");
  assert.equal(core.resolveQuery("example.com 是什么"), "https://www.bing.com/search?q=example.com%20%E6%98%AF%E4%BB%80%E4%B9%88");
  assert.equal(
    core.resolveQuery("javascript:alert(1)"),
    "https://www.bing.com/search?q=" + encodeURIComponent("javascript:alert(1)")
  );
});

test("clock parts cover midnight, noon and 12-hour periods", () => {
  const pick = ({ main, period }) => ({ main, period });
  assert.deepEqual(pick(core.getClockParts(new Date(2026, 0, 1, 0, 5), true)), {
    main: "00:05",
    period: ""
  });
  assert.deepEqual(pick(core.getClockParts(new Date(2026, 0, 1, 0, 5), false)), {
    main: "12:05",
    period: "上午"
  });
  assert.deepEqual(pick(core.getClockParts(new Date(2026, 0, 1, 12, 30), false)), {
    main: "12:30",
    period: "下午"
  });
  assert.deepEqual(pick(core.getClockParts(new Date(2026, 0, 1, 15, 7), false)), {
    main: "3:07",
    period: "下午"
  });
});

test("greetings and CJK date labels", () => {
  assert.equal(core.getGreeting(2), "夜深了");
  assert.equal(core.getGreeting(7), "早上好");
  assert.equal(core.getGreeting(10), "上午好");
  assert.equal(core.getGreeting(12), "中午好");
  assert.equal(core.getGreeting(16), "下午好");
  assert.equal(core.getGreeting(21), "晚上好");
  assert.equal(core.getGreeting(23), "夜深了");
  assert.equal(core.getDateLabel(new Date(2026, 11, 24, 12, 0)), "12月24日 · 星期四");
});

test("export and import round trip, imports reject unrelated files", () => {
  const settings = core.normalizeSettings({
    engine: "google",
    shortcuts: [{ title: "Docs", url: "docs.example.com" }]
  });
  const payload = core.createExportPayload(settings, new Date("2026-12-24T08:00:00Z"));
  assert.equal(payload.app, "mirage-startpage");
  assert.equal(payload.exportedAt, "2026-12-24T08:00:00.000Z");
  const result = core.parseImportPayload(JSON.stringify(payload));
  assert.equal(result.ok, true);
  assert.equal(result.settings.engine, "google");
  assert.equal(result.settings.shortcuts[0].url, "https://docs.example.com/");
  assert.equal(core.parseImportPayload("{oops").ok, false);
  assert.equal(core.parseImportPayload('"just a string"').ok, false);
  assert.equal(core.parseImportPayload('{"hello":"world"}').ok, false);
});

test("local suggestions rank history, shortcuts, curated phrases and generated rows", () => {
  const rows = suggest.generateSuggestions("天气", {
    history: ["今天天气", "Python 教程"],
    shortcuts: core.DEFAULT_SHORTCUTS
  });
  assert.ok(rows.length >= 4 && rows.length <= 8);
  assert.deepEqual(rows[0], {
    text: "今天天气",
    kind: "history",
    hint: "最近搜索"
  });
  assert.ok(rows.some((row) => row.kind === "curated" && row.text === "天气预报"));
  assert.equal(new Set(rows.map((row) => row.text.toLowerCase())).size, rows.length);

  const githubRows = suggest.generateSuggestions("git", {
    shortcuts: core.DEFAULT_SHORTCUTS
  });
  const github = githubRows.find((row) => row.text === "GitHub");
  assert.equal(github.kind, "shortcut");
  assert.equal(github.url, "https://github.com/");
  assert.equal(github.hint, "打开");
  assert.equal(githubRows.filter((row) => row.text.toLowerCase() === "github").length, 1);
  assert.ok(githubRows.some((row) => row.text === "Git 教程"));
  assert.deepEqual(suggest.generateSuggestions("", { history: ["天气"] }), []);
  assert.deepEqual(suggest.generateSuggestions("   ", { history: ["天气"] }), []);
});

test("generated suggestions adapt to query shape and respect the row limit", () => {
  const unknown = suggest.generateSuggestions("量子纠缠");
  assert.ok(unknown.length >= 4);
  assert.ok(unknown.every((row) => row.kind === "generated" && row.hint === "猜你想搜"));
  assert.ok(unknown.some((row) => row.text === "量子纠缠是什么"));

  const learning = suggest.generateSuggestions("如何学习Python");
  assert.deepEqual(
    learning.map((row) => row.text),
    ["Python 教程", "Python 入门", "Python 学习路线", "Python 是什么"]
  );
  assert.ok(learning.every((row) => row.kind === "generated"));

  const learningEnglish = suggest.generateSuggestions("如何学习英语");
  assert.deepEqual(
    learningEnglish.map((row) => row.text),
    ["英语 教程", "英语 入门", "英语 学习路线", "英语 是什么"]
  );

  const howTo = suggest.generateSuggestions("how to learn python");
  assert.deepEqual(
    howTo.map((row) => row.text),
    ["how to learn python step by step", "how to learn python for beginners"]
  );

  const limited = suggest.generateSuggestions("Python", {
    history: ["Python 教程", "Python 虚拟环境"],
    shortcuts: core.DEFAULT_SHORTCUTS,
    limit: 3
  });
  assert.equal(limited.length, 3);
  assert.equal(limited[0].kind, "history");
  assert.equal(suggest.CURATED_QUERIES.includes("Python 教程"), true);
});

test("local search history normalizes, de-duplicates, keeps newest first and caps length", () => {
  assert.deepEqual(suggest.normalizeHistory(null), []);
  assert.deepEqual(
    suggest.normalizeHistory(["  Python   教程 ", "python 教程", "", 42, "天气", "天气"]),
    ["Python 教程", "天气"]
  );
  const remembered = suggest.rememberQuery(
    ["天气", "Python 教程", "天气"],
    "  新的   搜索  "
  );
  assert.deepEqual(remembered.slice(0, 3), ["新的 搜索", "天气", "Python 教程"]);
  assert.equal(remembered.length, 3);
  assert.equal(suggest.normalizeHistory(["天气"]).length, 1);

  const many = Array.from({ length: 30 }, (_, index) => "query-" + index);
  const capped = suggest.normalizeHistory(many);
  assert.equal(capped.length, suggest.MAX_HISTORY);
  assert.equal(capped[0], "query-0");
  assert.equal(capped.at(-1), "query-" + (suggest.MAX_HISTORY - 1));
  assert.equal(suggest.rememberQuery(many, "newest")[0], "newest");
  assert.equal(suggest.rememberQuery(many, "newest").length, suggest.MAX_HISTORY);
  assert.equal(suggest.rememberQuery(many, "   ").length, suggest.MAX_HISTORY);
  assert.equal(Array.isArray(many) && many.length, 30, "input history is not mutated");
});


test("v0.9 preferences default to non-intrusive values and normalize", () => {
  const defaults = core.normalizeSettings(null);
  assert.equal(defaults.showLunar, true);
  assert.equal(defaults.showNotes, false);
  assert.equal(defaults.searchPrefixes, true);
  assert.equal(defaults.shortcutKeys, true);
  assert.equal(defaults.rotateWallpaper, false);
  assert.equal(defaults.rotateInterval, 30);
  const custom = core.normalizeSettings({
    showLunar: false,
    showNotes: true,
    searchPrefixes: false,
    shortcutKeys: false,
    rotateWallpaper: true,
    rotateInterval: 15
  });
  assert.equal(custom.showLunar, false);
  assert.equal(custom.showNotes, true);
  assert.equal(custom.searchPrefixes, false);
  assert.equal(custom.shortcutKeys, false);
  assert.equal(custom.rotateWallpaper, true);
  assert.equal(custom.rotateInterval, 15);
  assert.equal(core.normalizeSettings({ rotateInterval: 7 }).rotateInterval, 30);
  assert.equal(core.normalizeSettings({ rotateInterval: "60" }).rotateInterval, 30);
  assert.equal(core.normalizeSettings({ showNotes: "yes" }).showNotes, false);
});

test("search prefix parsing resolves g / b / d to explicit engines", () => {
  assert.deepEqual(core.parseSearchPrefix("g 毛玻璃"), { engine: "google", query: "毛玻璃" });
  assert.deepEqual(core.parseSearchPrefix("b 天气"), { engine: "baidu", query: "天气" });
  assert.deepEqual(core.parseSearchPrefix("d python tutorial"), {
    engine: "duckduckgo",
    query: "python tutorial"
  });
  assert.deepEqual(core.parseSearchPrefix("bing 测试"), { engine: "bing", query: "测试" });
  assert.deepEqual(core.parseSearchPrefix("百度 测试"), { engine: "baidu", query: "测试" });
  assert.deepEqual(core.parseSearchPrefix("G 大写"), { engine: "google", query: "大写" });
  assert.equal(core.parseSearchPrefix("g ").query, "");
  assert.equal(core.parseSearchPrefix("g"), null);
  assert.equal(core.parseSearchPrefix("go 语言"), null);
  assert.equal(core.parseSearchPrefix("hello world"), null);
  assert.equal(core.parseSearchPrefix("g"), null);

  assert.equal(
    core.resolveQuery("g 毛玻璃"),
    "https://www.google.com/search?q=" + encodeURIComponent("毛玻璃")
  );
  assert.equal(
    core.resolveQuery("b 天气", "google"),
    "https://www.baidu.com/s?wd=" + encodeURIComponent("天气")
  );
  assert.equal(
    core.resolveQuery("d rust"),
    "https://duckduckgo.com/?q=rust"
  );
  // A bare prefix is not a searchable query on its own.
  assert.equal(core.resolveQuery("g "), "https://www.bing.com/search?q=g");
  // Prefixes can be disabled and then stay literal.
  assert.equal(
    core.resolveQuery("g 毛玻璃", "bing", { prefixes: false }),
    "https://www.bing.com/search?q=" + encodeURIComponent("g 毛玻璃")
  );
  // URLs after a prefix still navigate directly.
  assert.equal(core.resolveQuery("g example.com"), "https://example.com/");
});

test("suggestions honour engine prefixes and hint the engine", () => {
  const parsePrefix = core.parseSearchPrefix;
  const googleRows = suggest.generateSuggestions("g 天气", {
    history: ["天气预报"],
    shortcuts: core.DEFAULT_SHORTCUTS,
    parsePrefix
  });
  assert.ok(googleRows.length > 0);
  assert.ok(googleRows.every((row) => row.engine === "google" && row.prefix));
  assert.equal(googleRows[0].text, "天气预报");
  assert.equal(googleRows[0].kind, "history");

  const gitRows = suggest.generateSuggestions("g git", {
    shortcuts: core.DEFAULT_SHORTCUTS,
    parsePrefix
  });
  assert.equal(gitRows[0].text, "GitHub");
  assert.equal(gitRows[0].url, "https://github.com/");
  assert.equal(gitRows[0].hint, "打开");
  assert.ok(gitRows.some((row) => row.kind === "curated" && row.hint === "Google"));

  const plain = suggest.generateSuggestions("天气", {
    history: ["天气预报"],
    shortcuts: core.DEFAULT_SHORTCUTS
  });
  assert.equal(plain[0].kind, "history");
  assert.equal(plain[0].engine, undefined);
  assert.equal(plain[0].hint, "最近搜索");

  // Without a query after the prefix there is nothing to suggest.
  assert.deepEqual(suggest.generateSuggestions("g ", { parsePrefix }), []);
  assert.deepEqual(suggest.generateSuggestions("   ", { parsePrefix }), []);
});

test("lunar calendar converts known dates and handles leap months", () => {
  const lunar = (y, m, d) => core.toLunar(new Date(y, m - 1, d));
  assert.equal(lunar(2026, 2, 17).text, "正月初一");
  assert.equal(core.getLunarLabel(new Date(2026, 1, 17)), "正月初一 · 春节");
  assert.equal(lunar(2025, 1, 29).text, "正月初一");
  assert.equal(lunar(2024, 2, 10).text, "正月初一");
  assert.equal(lunar(2020, 1, 25).text, "正月初一");
  assert.equal(lunar(2023, 1, 22).text, "正月初一");
  assert.equal(lunar(2025, 10, 6).text, "八月十五");
  assert.equal(core.getLunarLabel(new Date(2025, 9, 6)), "八月十五 · 中秋");
  assert.equal(core.getLunarLabel(new Date(2026, 5, 19)), "五月初五 · 端午");
  assert.equal(lunar(2025, 7, 25).isLeap, true);
  assert.equal(lunar(2025, 7, 25).text, "闰六月初一");
  assert.equal(lunar(2026, 1, 1).text, "冬月十三");
  assert.equal(core.toLunar(new Date(1899, 5, 1)), null);
  assert.equal(core.toLunar(new Date(2200, 1, 1)), null);
  assert.equal(core.toLunar(new Date("invalid")), null);
});

test("solar terms fall on the expected dates and only on term days", () => {
  const term = (y, m, d) => core.getSolarTerm(new Date(y, m - 1, d));
  assert.equal(term(2026, 3, 20), "春分");
  assert.equal(term(2026, 6, 21), "夏至");
  assert.equal(term(2026, 9, 23), "秋分");
  assert.equal(term(2026, 12, 22), "冬至");
  assert.equal(term(2026, 1, 20), "大寒");
  assert.equal(term(2026, 2, 4), "");
  assert.equal(term(2025, 12, 21), "冬至");
  assert.equal(term(2024, 2, 4), "");
  assert.equal(term(2024, 2, 3), "立春");
  assert.equal(term(2026, 2, 3), "立春");
  assert.equal(term(2026, 2, 4), "");
  assert.equal(term(2026, 3, 21), "");
  assert.equal(core.getSolarTerm(new Date(1800, 0, 1)), "");
  assert.equal(core.getSolarTerm(new Date("invalid")), "");
  // A term day's lunar label includes the term name.
  assert.equal(core.getLunarLabel(new Date(2026, 2, 20)), "二月初二 · 春分");
});

test("live wallpaper quality controller lowers frame rate on slow frames and low battery", () => {
  const lw = require("../lib/live-wallpaper.js");
  const q = lw.createQualityController();
  assert.equal(q.level, "full");
  assert.ok(Math.abs(q.interval() - lw.FRAME_INTERVALS.full) < 1e-6);
  let t = 0;
  for (let index = 0; index < 30; index += 1) {
    const next = t + 60;
    q.noteFrame(next, t);
    t = next;
  }
  assert.notEqual(q.level, "full");
  assert.ok(q.interval() >= lw.FRAME_INTERVALS.medium);
  // Low battery clamps to 20fps even at the lowest level.
  q.setBattery(true);
  assert.ok(q.interval() >= lw.FRAME_INTERVALS.medium);
  q.setBattery(false);
  q.reset();
  assert.equal(q.level, "full");
  assert.ok(Math.abs(q.interval() - lw.FRAME_INTERVALS.full) < 1e-6);
});

test("anime ambient fx module exposes the eight scene effects and a frame-rate controller", () => {
  const fx = require("../lib/anime-fx.js");
  assert.deepEqual(fx.EFFECT_KEYS, [
    "hills",
    "coast",
    "night",
    "magnolia",
    "sky",
    "jiangnan",
    "palace",
    "shrine",
    "butterfly",
    "butterfly-night",
    "suimo",
    "title"
  ]);
  for (const key of ["hills", "coast", "night", "magnolia", "sky", "jiangnan", "palace", "shrine"]) {
    assert.equal(fx.hasEffect(key), true, `missing anime fx: ${key}`);
  }
  assert.equal(fx.hasEffect("nonexistent"), false);
  assert.equal(fx.hasEffect(null), false);

  const q = fx.createQualityController();
  assert.equal(q.level, "full");
  assert.ok(Math.abs(q.interval() - fx.FRAME_INTERVALS.full) < 1e-6);
  let t = 0;
  for (let index = 0; index < 24; index += 1) {
    const next = t + 60;
    q.noteFrame(next, t);
    t = next;
  }
  assert.notEqual(q.level, "full");
  assert.ok(q.interval() >= fx.FRAME_INTERVALS.medium);
  q.setBattery(true);
  assert.equal(q.level, "low");
  q.reset();
  assert.equal(q.level, "full");
  assert.ok(Math.abs(q.interval() - fx.FRAME_INTERVALS.full) < 1e-6);

  // Every anime scene declares an fx key that the module can render.
  for (const [key, scene] of Object.entries(core.SCENES)) {
    if (!scene.anime) continue;
    assert.equal(fx.hasEffect(scene.anime), true, `scene ${key} points at missing fx ${scene.anime}`);
  }
});

test("notes and rotation helpers stay within limits", () => {
  assert.equal(core.LIMITS.maxNotes >= 12, true);
  assert.equal(core.LIMITS.maxNoteLength, 200);
  const payload = core.createExportPayload({
    engine: "google",
    showNotes: true,
    rotateWallpaper: true,
    rotateInterval: 60
  });
  const imported = core.parseImportPayload(JSON.stringify(payload));
  assert.equal(imported.ok, true);
  assert.equal(imported.settings.showNotes, true);
  assert.equal(imported.settings.rotateWallpaper, true);
  assert.equal(imported.settings.rotateInterval, 60);
});

/* ------------------------------------------------------------------ */
/* v0.11: 「玉兰庭」 magnolia-court                                      */
/* ------------------------------------------------------------------ */

/** Relative luminance (WCAG 2.x) of an sRGB colour. */
function relativeLuminance([r, g, b]) {
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Reads the custom properties of one `html[data-scene="key"] { … }` block. */
function readSceneVars(css, key) {
  const start = css.indexOf('html[data-scene="' + key + '"] {');
  assert.ok(start >= 0, `missing css block for ${key}`);
  const lineEnd = css.indexOf("\n}", start);
  const block = css.slice(start, lineEnd);
  const vars = {};
  for (const match of block.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    vars[match[1]] = match[2].trim();
  }
  return vars;
}

/** A tiny deterministic 2D context that records draw calls. */
function makeFakeCanvasContext(log) {
  const ctx = {
    globalAlpha: 1,
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "butt",
    setTransform() {},
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect(...args) {
      log.push({ op: "fillRect", alpha: ctx.globalAlpha, args });
    },
    beginPath() {},
    moveTo() {},
    lineTo() {},
    bezierCurveTo() {},
    quadraticCurveTo() {},
    arc() {},
    ellipse() {},
    fill() {},
    stroke() {},
    closePath() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    drawImage(...args) {
      log.push({ op: "drawImage", alpha: ctx.globalAlpha, args });
    },
    clearRect() {}
  };
  return ctx;
}

/**
 * Loads lib/anime-fx.js in a fresh VM context with a fake DOM canvas so the
 * real builder + drawer + loop state machine can be exercised without a
 * browser. Returns helpers for driving rAF frames.
 */
function loadAnimeFxHarness() {
  const vm = require("node:vm");
  const state = {
    log: [],
    frames: [],
    motionReduce: false,
    visibility: []
  };
  function fakeCanvas() {
    const canvas = {
      width: 0,
      height: 0,
      dataset: {},
      style: {},
      addEventListener() {},
      removeEventListener() {},
      getContext: () => makeFakeCanvasContext(state.log),
      getBoundingClientRect: () => ({ width: 640, height: 360 })
    };
    return canvas;
  }
  const serverWindow = {
    innerWidth: 640,
    innerHeight: 360,
    devicePixelRatio: 1,
    matchMedia: () => ({
      get matches() {
        return state.motionReduce;
      },
      addEventListener() {},
      removeEventListener() {}
    }),
    addEventListener() {},
    removeEventListener() {}
  };
  const serverDocument = {
    get hidden() {
      return state.hidden;
    },
    addEventListener(type, fn) {
      state.visibility.push(fn);
    },
    removeEventListener() {},
    createElement: () => fakeCanvas()
  };
  const sandbox = {
    window: serverWindow,
    document: serverDocument,
    devicePixelRatio: 1,
    requestAnimationFrame: (fn) => {
      state.frames.push(fn);
      return state.frames.length;
    },
    cancelAnimationFrame: () => {}
  };
  const source =
    fs.readFileSync(path.join(__dirname, "..", "lib", "anime-fx.js"), "utf8") +
    "\n;this.__api = MirageAnimeFx;";
  vm.runInNewContext(source, sandbox, { filename: "anime-fx.js" });
  return { api: sandbox.__api, state, serverDocument };
}

test("magnolia-court scene is registered in the anime group, cycle and rotation", () => {
  const scene = core.SCENES["magnolia-court"];
  assert.ok(scene, "missing magnolia-court scene");
  assert.equal(scene.name, "玉兰庭");
  assert.equal(scene.image, "assets/wallpapers/magnolia-court.webp");
  assert.equal(scene.preview, 'url("assets/wallpapers/magnolia-court-thumb.webp")');
  assert.equal(scene.anime, "magnolia");
  assert.equal(scene.group, "anime");
  assert.equal(core.getSceneType("magnolia-court"), "anime");
  assert.equal(core.getSceneGroup("magnolia-court"), "anime");
  assert.equal(core.normalizeSettings({ scene: "magnolia-court" }).scene, "magnolia-court");

  // The scene sits in the anime block right after 星湖; since v0.12 the four
  // new anime scenes follow it, so it is no longer the last anime entry (see
  // the v0.12 ordering test below).
  const keys = Object.keys(core.SCENES);
  const magnoliaIndex = keys.indexOf("magnolia-court");
  assert.equal(magnoliaIndex, keys.indexOf("forest-shrine") + 1);
  const animeKeys = keys.filter((key) => core.getSceneGroup(key) === "anime");
  assert.equal(animeKeys.indexOf("magnolia-court"), animeKeys.indexOf("forest-shrine") + 1);
  assert.equal(core.getSceneGroup(keys[magnoliaIndex - 1]), "anime");

  // The wallpaper and its thumbnail ship with the extension (no remote URL).
  const root = path.join(__dirname, "..");
  const imagePath = path.join(root, scene.image);
  const thumbPath = path.join(root, "assets/wallpapers/magnolia-court-thumb.webp");
  assert.ok(fs.existsSync(imagePath), "missing magnolia-court.webp");
  assert.ok(fs.existsSync(thumbPath), "missing magnolia-court-thumb.webp");
  assert.ok(fs.statSync(imagePath).size > 80 * 1024);
  assert.ok(fs.statSync(thumbPath).size > 8 * 1024);
  const head = fs.readFileSync(imagePath).subarray(0, 12).toString("ascii");
  assert.equal(head.slice(0, 4), "RIFF");
  assert.equal(head.slice(8, 12), "WEBP");

  // Old saved settings keep working: previous choices are not rewritten.
  const oldSettings = core.normalizeSettings({ version: 4, scene: "anime-night" });
  assert.equal(oldSettings.scene, "anime-night");
  assert.equal(oldSettings.version, 5);
  const imported = core.parseImportPayload(
    JSON.stringify({ app: "mirage-startpage", kind: "settings", settings: { scene: "magnolia-court" } })
  );
  assert.equal(imported.ok, true);
  assert.equal(imported.settings.scene, "magnolia-court");
});

test("magnolia-court effect draws petals, wall light, sky halo and honours motion, reduced motion and hidden pages", () => {
  const { api, state } = loadAnimeFxHarness();
  const fx = api.createAnimeFx({
    width: 0,
    height: 0,
    dataset: {},
    style: {},
    getContext: () => makeFakeCanvasContext(state.log),
    getBoundingClientRect: () => ({ width: 640, height: 360 })
  });
  state.hidden = false;
  fx.setScene("magnolia");
  assert.equal(fx.getScene(), "magnolia");
  assert.equal(fx.getState().scene, "magnolia");
  assert.equal(fx.getState().state, "playing");
  assert.ok(state.frames.length > 0, "loop should be scheduled");

  // First frame: the drawer should have painted halos, wall patches, breeze
  // zones and petals — with more than one distinct layer per frame.
  let clock = 1000;
  const step = (ms) => {
    clock += ms;
    const fn = state.frames.shift();
    assert.ok(fn, "no frame scheduled");
    fn(clock);
  };
  step(0);
  step(40);
  const drawn = state.log.filter((entry) => entry.op === "drawImage");
  assert.ok(drawn.length >= 12, `expected a full layer stack, got ${drawn.length} sprites`);
  // Petals are 48px sprites; halos and wall patches are 128-192px glows.
  const sizes = drawn.map((entry) => entry.args[3]);
  assert.ok(sizes.some((w) => w > 200), "sky halo should be a large soft sprite");
  assert.ok(sizes.some((w) => w > 60 && w < 200), "wall patches should be mid-size soft sprites");
  assert.ok(sizes.every((w) => w > 0), "sprite widths must be positive");

  // The loop advances elapsed time (30fps capped by the quality controller).
  const before = fx.getState().elapsed;
  step(40);
  assert.ok(fx.getState().elapsed > before, "elapsed should advance between frames");

  // prefers-reduced-motion: the loop stops and the status falls back to static.
  state.motionReduce = true;
  fx.setMotion(true);
  assert.equal(fx.getState().state, "static");
  state.motionReduce = false;
  fx.setMotion(false);
  assert.equal(fx.getState().state, "static");
  fx.setMotion(true);
  assert.equal(fx.getState().state, "playing");

  // Page hidden pauses the loop; becoming visible resumes it.
  state.hidden = true;
  state.visibility.forEach((fn) => fn());
  assert.equal(fx.getState().state, "static");
  state.hidden = false;
  state.visibility.forEach((fn) => fn());
  assert.equal(fx.getState().state, "playing");
  fx.destroy();
});

test("magnolia-court css tunes bright-wall legibility and only animates transform/opacity", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "newtab.css"), "utf8");
  const vars = readSceneVars(css, "magnolia-court");
  assert.equal(vars["scene-photo"], 'url("assets/wallpapers/magnolia-court.webp")');
  assert.ok(Number(vars["photo-duration"].replace("s", "")) >= 50, "slow camera drift expected");
  assert.ok(Number(vars["scene-drift-scale"]) > 1.04, "lens drift needs overscan to avoid edges");
  // The top eave and the bottom white wall both need a stronger veil than
  // the teal sky where the clock and search sit.
  const v = [1, 2, 3, 4, 5, 6].map((n) => Number(vars["veil-" + n]));
  // v0.15 keeps the artwork crisp: stops are edge-only and lighter than the
  // old full-coverage veil, but the extremes still outweigh the sky.
  assert.ok(v[0] > 0 && v[0] < 0.45, "top eave keeps a light edge veil");
  assert.ok(v[5] > 0 && v[5] < 0.5, "white wall keeps a light edge veil");
  assert.ok(v[2] <= v[0] && v[2] <= v[5], "sky veil should stay lighter than the extremes");
  const card = /rgba\((\d+),\s*(\d+),\s*(\d+),\s*([0-9.]+)\)/.exec(vars["scene-card-base"]);
  assert.ok(card, "scene-card-base should be an rgba glass tint");
  // Card tint luminance is deep enough that white text keeps contrast on
  // the bright white wall.
  assert.ok(relativeLuminance([+card[1], +card[2], +card[3]]) < 0.05);
  assert.ok(Number(card[4]) >= 0.42, "frosted cards need a darker base on a bright scene");

  // The scene-specific shade adds extra weight near the eave and the wall.
  // v0.15: every anime scene (including 玉兰庭) shares the edge-only veil
  // gradient, and the full-screen shade uses the user's veil strength.
  const shadeStart = css.indexOf('html[data-scene="magnolia-court"][data-scene-type="anime"] .scene-shade {');
  assert.ok(shadeStart >= 0, "missing magnolia scene-shade rule");
  const shadeBlock = css.slice(shadeStart, css.indexOf("}", shadeStart));
  assert.match(shadeBlock, /var\(--scene-veil-grad\)/);
  assert.ok(vars["scene-veil-grad"].includes("linear-gradient(180deg"), "edge gradient expected");
  assert.ok(!/radial-gradient/.test(vars["scene-veil-grad"]), "no centre vignette");

  // The settings thumbnail preview borrows the same effect key, so the
  // 玉兰庭 tile in the settings grid gets its live mini canvas.
  const animeGrid = /\.scene-grid--anime\s*\{([^}]*)\}/.exec(css);
  assert.ok(animeGrid, "missing .scene-grid--anime rule");
  assert.match(animeGrid[1], /repeat\(4,\s*minmax\(0,\s*1fr\)\)/, "4 anime scenes should fill one row");

  // Every keyframe in the stylesheet only animates transform/opacity.
  for (const match of css.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)) {
    const bodyStart = match.index + match[0].length;
    let depth = 1;
    let cursor = bodyStart;
    while (depth > 0 && cursor < css.length) {
      if (css[cursor] === "{") depth += 1;
      else if (css[cursor] === "}") depth -= 1;
      cursor += 1;
    }
    const body = css.slice(bodyStart, cursor - 1);
    const props = new Set();
    for (const prop of body.matchAll(/([a-z-]+)\s*:/g)) props.add(prop[1]);
    const allowed = new Set(["transform", "opacity", "background-position"]);
    for (const prop of props) {
      assert.ok(allowed.has(prop), `@keyframes ${match[1]} animates non-composited property ${prop}`);
    }
  }
});

/* ------------------------------------------------------------------ */
/* v0.12: 云屿 / 江南 / 雪宫 / 森社 + 视频壁纸（真·动图）               */
/* ------------------------------------------------------------------ */

test("v0.12 registers four anime scenes in order, cycle, rotation and the anime group", () => {
  const keys = Object.keys(core.SCENES);
  const expected = ["anime-sky", "jiangnan", "palace-snow", "forest-shrine"];
  // v0.15 appends 蝶影 / 蝶影夜 after 玉兰庭, so the four v0.12 scenes sit at
  // slice(15, 19) and the cycle wraps from the last scene back to 雪湖.
  assert.deepEqual(keys.slice(15, 19), expected);
  assert.deepEqual(keys.slice(-3), ["anime-girl", "anime-girl2", "suimo"]);
  // They sit right after 星湖 and before 玉兰庭, so the "换一张风景" cycle and
  // the automatic rotation reach them in grid order.
  assert.equal(keys.indexOf("anime-sky"), keys.indexOf("anime-night") + 1);
  assert.equal(keys.indexOf("magnolia-court"), keys.indexOf("forest-shrine") + 1);
  assert.equal(keys[(keys.length - 1 + 1) % keys.length], keys[0]);
  const animeKeys = keys.filter((key) => core.getSceneGroup(key) === "anime");
  assert.equal(animeKeys.length, 10);
  assert.deepEqual(animeKeys.slice(3, 7), expected);

  const meta = {
    "anime-sky": { name: "云屿", image: "assets/wallpapers/anime-sky.webp", anime: "sky" },
    jiangnan: { name: "江南", image: "assets/wallpapers/jiangnan.webp", anime: "jiangnan" },
    "palace-snow": { name: "雪宫", image: "assets/wallpapers/palace-snow.webp", anime: "palace" },
    "forest-shrine": { name: "森社", image: "assets/wallpapers/forest-shrine.webp", anime: "shrine" }
  };
  const root = path.join(__dirname, "..");
  for (const key of expected) {
    const scene = core.SCENES[key];
    assert.ok(scene, `missing scene ${key}`);
    assert.equal(scene.name, meta[key].name);
    assert.equal(scene.image, meta[key].image);
    assert.equal(scene.preview, 'url("' + meta[key].image.replace(/\.webp$/, "-thumb.webp") + '")');
    assert.equal(scene.anime, meta[key].anime);
    assert.equal(scene.group, "anime");
    assert.equal(core.getSceneType(key), "anime");
    assert.equal(core.getSceneGroup(key), "anime");
    assert.equal(core.normalizeSettings({ scene: key }).scene, key);
    const imagePath = path.join(root, scene.image);
    const thumbPath = path.join(root, meta[key].image.replace(/\.webp$/, "-thumb.webp"));
    assert.ok(fs.existsSync(imagePath), `missing ${scene.image}`);
    assert.ok(fs.existsSync(thumbPath), `missing thumbnail for ${key}`);
    assert.equal(fs.readFileSync(imagePath).subarray(0, 4).toString("ascii"), "RIFF");
    assert.equal(fs.readFileSync(imagePath).subarray(8, 12).toString("ascii"), "WEBP");
    assert.ok(fs.statSync(imagePath).size > 80 * 1024, `image too small: ${key}`);
    assert.ok(fs.statSync(thumbPath).size > 8 * 1024, `thumbnail too small: ${key}`);
  }
  // 云屿 / 江南 / 雪宫 reserve a video; 森社 and the rest stay still-image + Canvas.
  for (const key of ["anime-sky", "jiangnan", "palace-snow"]) {
    assert.equal(core.getSceneVideo(key), "assets/wallpapers/" + key + ".mp4");
  }
  for (const key of ["forest-shrine", "anime-hills", "winter"]) {
    assert.equal(core.getSceneVideo(key), "");
    assert.equal(core.hasSceneVideo(key), false);
  }
  // Video wallpapers are optional files: hasSceneVideo() must reflect what is
  // actually on disk. 江南 and 雪宫 ship their mp4 now; 云屿 may still be
  // missing, in which case the page falls back to the still image + Canvas.
  for (const key of expected) {
    const declared = Boolean(core.getSceneVideo(key));
    const videoPath = path.join(root, "assets/wallpapers/" + key + ".mp4");
    const present = declared && fs.existsSync(videoPath) && fs.statSync(videoPath).size > 1024;
    assert.equal(core.hasSceneVideo(key), present, `hasSceneVideo disagrees with disk for ${key}`);
  }
  for (const key of ["jiangnan", "palace-snow"]) {
    assert.equal(core.hasSceneVideo(key), true, key + ".mp4 is bundled");
    // A real mp4 (ISO-BMFF `ftyp` box), not a placeholder.
    const mp4 = fs.readFileSync(path.join(root, "assets/wallpapers/" + key + ".mp4"));
    assert.equal(mp4.subarray(4, 8).toString("ascii"), "ftyp", key + ".mp4 should be an mp4");
  }
  // Old saved settings still resolve, and unknown video entries are ignored.
  const old = core.normalizeSettings({ version: 4, scene: "anime-night" });
  assert.equal(old.scene, "anime-night");
  assert.equal(outsideVideo("anime-sky"), "");
  // Import/export round-trips the new scene ids.
  const payload = core.createExportPayload({ scene: "palace-snow" });
  const parsed = core.parseImportPayload(JSON.stringify(payload));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.settings.scene, "palace-snow");
});

/** getSceneVideo must never hand out remote or unsafe URLs. */
function outsideVideo(key) {
  const original = core.SCENES[key].video;
  core.SCENES[key].video = "https://example.com/x.mp4";
  const remote = core.getSceneVideo(key);
  core.SCENES[key].video = original;
  return remote;
}

test("v0.12 fx draws every new scene with its own layers and respects motion, reduced motion and hidden pages", () => {
  // Build a fresh harness per scene so the fake canvas context log is clean.
  const layers = {
    sky: { minSprites: 14, maxWidth: 400 },
    jiangnan: { minSprites: 10, maxWidth: 400 },
    palace: { minSprites: 20, maxWidth: 300 },
    shrine: { minSprites: 20, maxWidth: 400 }
  };
  for (const [key, spec] of Object.entries(layers)) {
    const { api, state } = loadAnimeFxHarness();
    const fx = api.createAnimeFx({
      width: 0,
      height: 0,
      dataset: {},
      style: {},
      getContext: () => makeFakeCanvasContext(state.log),
      getBoundingClientRect: () => ({ width: 640, height: 360 })
    });
    state.hidden = false;
    fx.setScene(key);
    assert.equal(fx.getScene(), key);
    assert.equal(fx.getState().state, "playing");
    assert.ok(state.frames.length > 0, `${key}: loop should be scheduled`);
    let clock = 1000;
    const step = (ms) => {
      clock += ms;
      const fn = state.frames.shift();
      assert.ok(fn, `${key}: no frame scheduled`);
      fn(clock);
    };
    step(0);
    step(40);
    const drawn = state.log.filter((entry) => entry.op === "drawImage");
    assert.ok(drawn.length >= spec.minSprites, `${key}: expected a full layer stack, got ${drawn.length}`);
    const widths = drawn.map((entry) => entry.args[3]);
    assert.ok(widths.some((w) => w > 100), `${key}: expected large soft glow sprites`);
    assert.ok(widths.every((w) => w > 0), `${key}: sprite widths must be positive`);
    // The palette stays within a sane range and every layer is composite.
    assert.ok(drawn.every((entry) => entry.args[4] > 0), `${key}: sprite heights must be positive`);

    const before = fx.getState().elapsed;
    step(40);
    assert.ok(fx.getState().elapsed > before, `${key}: elapsed should advance`);

    // prefers-reduced-motion stops the loop and falls back to static.
    state.motionReduce = true;
    fx.setMotion(true);
    assert.equal(fx.getState().state, "static");
    state.motionReduce = false;
    fx.setMotion(false);
    assert.equal(fx.getState().state, "static");
    fx.setMotion(true);
    assert.equal(fx.getState().state, "playing");

    // Page hidden pauses, becoming visible resumes.
    state.hidden = true;
    state.visibility.forEach((fn) => fn());
    assert.equal(fx.getState().state, "static");
    state.hidden = false;
    state.visibility.forEach((fn) => fn());
    assert.equal(fx.getState().state, "playing");
    fx.destroy();
  }
});

test("v0.12 scenes tune CSS legibility per artwork and keep the anime grid consistent", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "newtab.css"), "utf8");
  const expectations = {
    "anime-sky": { photo: "assets/wallpapers/anime-sky.webp", brightEnd: true },
    jiangnan: { photo: "assets/wallpapers/jiangnan.webp", brightEnd: true },
    "palace-snow": { photo: "assets/wallpapers/palace-snow.webp", brightEnd: false },
    "forest-shrine": { photo: "assets/wallpapers/forest-shrine.webp", brightEnd: true }
  };
  for (const [key, spec] of Object.entries(expectations)) {
    const vars = readSceneVars(css, key);
    assert.equal(vars["scene-photo"], 'url("' + spec.photo + '")');
    assert.ok(Number(vars["photo-duration"].replace("s", "")) >= 50, `${key}: slow camera drift expected`);
    assert.ok(Number(vars["scene-drift-scale"]) > 1.04, `${key}: lens drift needs overscan`);
    const veils = [1, 2, 3, 4, 5, 6].map((n) => Number(vars["veil-" + n]));
    assert.ok(veils.every((v) => v >= 0.03 && v <= 0.45), `${key}: veil stops out of range`);
    assert.ok(vars["scene-veil-grad"], `${key}: shared edge veil gradient expected`);
    if (spec.brightEnd) {
      assert.ok(veils[5] >= 0.26, `${key}: bright lower artwork keeps the strongest edge veil`);
      assert.ok(veils[5] > veils[2], `${key}: bottom should be darker than the sky`);
    } else {
      assert.ok(veils[5] > veils[2], "night sky should stay lighter than the wall/snow at the bottom");
    }
    const card = /rgba\((\d+),\s*(\d+),\s*(\d+),\s*([0-9.]+)\)/.exec(vars["scene-card-base"]);
    assert.ok(card, `${key}: scene-card-base should be an rgba glass tint`);
    assert.ok(relativeLuminance([+card[1], +card[2], +card[3]]) < 0.05);
    assert.ok(Number(card[4]) >= 0.48, `${key}: frosted cards need a deeper base on bright scenes`);
    // Each scene ships its own tuned .scene-shade rule.
    // v0.15: every anime scene shares one edge-only veil gradient rule.
    const shadeStart = css.indexOf('html[data-scene="' + key + '"][data-scene-type="anime"] .scene-shade {');
    assert.ok(shadeStart >= 0, `${key}: missing scene-shade rule`);
    const shadeBlock = css.slice(shadeStart, css.indexOf("}", shadeStart));
    assert.match(shadeBlock, /var\(--scene-veil-grad\)/);
    assert.ok(css.includes("body.has-custom .scene-shade"), `${key}: missing custom-background reset`);
  }
  // The anime grid still fits four columns per row; eight tiles wrap in two
  // rows automatically (grid-auto-flow is row by default).
  const animeGrid = /\.scene-grid--anime\s*\{([^}]*)\}/.exec(css);
  assert.ok(animeGrid, "missing .scene-grid--anime rule");
  assert.match(animeGrid[1], /repeat\(4,\s*minmax\(0,\s*1fr\)\)/);
  // Video layer rules exist: overlay above the photo, hidden for custom
  // backgrounds and reduced motion, Canvas fades out while the video plays.
  assert.ok(css.includes(".scene-video {"));
  assert.ok(css.includes('html[data-scene-type="anime"] .scene-video.is-active'));
  assert.ok(css.includes("body.has-custom .scene-video"));
  assert.ok(css.includes("html[data-motion=\"off\"] .scene-video"));
  const reducedMotion = css.slice(css.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(reducedMotion, /\.scene-video/);
  // Every @keyframes entry still only animates transform/opacity.
  for (const match of css.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)) {
    const bodyStart = match.index + match[0].length;
    let depth = 1;
    let cursor = bodyStart;
    while (depth > 0 && cursor < css.length) {
      if (css[cursor] === "{") depth += 1;
      else if (css[cursor] === "}") depth -= 1;
      cursor += 1;
    }
    const body = css.slice(bodyStart, cursor - 1);
    const props = new Set();
    for (const prop of body.matchAll(/([a-z-]+)\s*:/g)) props.add(prop[1]);
    const allowed = new Set(["transform", "opacity", "background-position"]);
    for (const prop of props) {
      assert.ok(allowed.has(prop), `@keyframes ${match[1]} animates non-composited property ${prop}`);
    }
  }
});

test("v0.12 video wallpaper markup, version and manifest match the release", () => {
  const root = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(root, "newtab.html"), "utf8");
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  const js = fs.readFileSync(path.join(root, "newtab.js"), "utf8");
  assert.equal(manifest.version, "0.15.2");
  assert.ok(html.includes("v0.15.2"), "newtab.html should show v0.15.2");
  // Permission stays storage-only and nothing loads remotely.
  assert.deepEqual(manifest.permissions, ["storage"]);
  assert.equal(manifest.host_permissions, undefined);
  assert.ok(!/https?:\/\//.test(manifest.permissions.join(",")));
  // The full-screen video element: autoplay, muted, loop, playsinline.
  const videoTag = /<video id="wallpaper-video"[^>]*>/.exec(html);
  assert.ok(videoTag, "missing #wallpaper-video element");
  for (const attr of ["autoplay", "muted", "loop", "playsinline", "aria-hidden=\"true\""]) {
    assert.ok(videoTag[0].includes(attr), `video element is missing ${attr}`);
  }
  assert.ok(!videoTag[0].includes("controls"), "wallpaper video must not show controls");
  // The video layer sits above the photo and below the Canvas effects.
  const backdrop = html.slice(html.indexOf('<div class="backdrop"'), html.indexOf('<div class="app">'));
  assert.ok(backdrop.indexOf('id="wallpaper-image"') < backdrop.indexOf('id="wallpaper-video"'));
  assert.ok(backdrop.indexOf('id="wallpaper-video"') < backdrop.indexOf('id="anime-canvas"'));
  // newtab.js drives the video: poster from the still WebP, error fallback,
  // pause on hidden / reduced motion / motion-off, resume on visible.
  assert.ok(js.includes('video.setAttribute("poster", sceneMeta.image)'));
  assert.ok(js.includes('addEventListener("error", handleVideoError)'));
  assert.ok(js.includes("getSceneVideo(sceneKey)"));
  assert.ok(js.includes("prefers-reduced-motion: reduce"));
  // Only the scenes that declare a video may ship one; scenes without the
  // `video` field (forest-shrine, magnolia-court) stay still-image only.
  for (const key of ["forest-shrine", "magnolia-court", "anime-hills"]) {
    assert.equal(core.getSceneVideo(key), "");
    assert.equal(core.hasSceneVideo(key), false);
  }
});

/* ------------------------------------------------------------------ */
/* v0.15: 背景清晰化 / 蝶影视频 / 自定义视频 / 收藏 / 时钟秒 / 历史      */
/* ------------------------------------------------------------------ */

test("v0.15 registers the two 蝶影 video scenes with still fallbacks and bundled mp4s", () => {
  const root = path.join(__dirname, "..");
  const keys = Object.keys(core.SCENES);
  assert.deepEqual(keys.slice(-3, -1), ["anime-girl", "anime-girl2"]);
  const meta = {
    "anime-girl": { name: "蝶影", image: "assets/wallpapers/anime-girl.webp", video: "assets/wallpapers/anime-girl.mp4", anime: "butterfly" },
    "anime-girl2": { name: "蝶影夜", image: "assets/wallpapers/anime-girl2.webp", video: "assets/wallpapers/anime-girl2.mp4", anime: "butterfly-night" }
  };
  for (const [key, spec] of Object.entries(meta)) {
    const scene = core.SCENES[key];
    assert.equal(scene.name, spec.name);
    assert.equal(scene.image, spec.image);
    assert.equal(scene.video, spec.video);
    assert.equal(scene.anime, spec.anime);
    assert.equal(scene.group, "anime");
    assert.equal(scene.subject, true, `${key} is a character close-up`);
    assert.equal(core.getSceneType(key), "anime");
    assert.equal(core.getSceneGroup(key), "anime");
    assert.equal(core.isSubjectScene(key), true);
    assert.equal(core.normalizeSettings({ scene: key }).scene, key);
    // The still image + thumbnail ship with the extension.
    for (const file of [spec.image, spec.image.replace(/\.webp$/, "-thumb.webp")]) {
      const full = path.join(root, file);
      assert.ok(fs.existsSync(full), `missing ${file}`);
      assert.ok(fs.statSync(full).size > 8 * 1024, `too small: ${file}`);
      const head = fs.readFileSync(full).subarray(0, 12).toString("ascii");
      assert.equal(head.slice(0, 4), "RIFF");
      assert.equal(head.slice(8, 12), "WEBP");
    }
    // The real video loop is bundled and is an ISO-BMFF mp4 (ftyp box).
    const mp4 = fs.readFileSync(path.join(root, spec.video));
    assert.equal(mp4.subarray(4, 8).toString("ascii"), "ftyp", `${key} must be an mp4`);
    assert.ok(mp4.length > 200 * 1024, `${key} mp4 should be a real loop`);
    assert.equal(core.getSceneVideo(key), spec.video);
    assert.equal(core.hasSceneVideo(key), true);
  }
  // Only the two close-ups are subject scenes.
  for (const key of ["winter", "anime-hills", "jiangnan", "anime-girl", "anime-girl2"]) {
    if (key === "anime-girl" || key === "anime-girl2") continue;
    assert.equal(core.isSubjectScene(key), false, key);
  }
  // Exported settings round-trip keeps the new scene ids; old settings stay valid.
  const parsed = core.parseImportPayload(core.createExportPayload({ scene: "anime-girl2" }));
  assert.equal(parsed.settings.scene, "anime-girl2");
  assert.equal(core.normalizeSettings({ version: 4, scene: "anime-girl" }).scene, "anime-girl");
});

test("v0.15 keeps the background crisp: light edge veil defaults, user veil slider and no full-screen blur", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "newtab.css"), "utf8");
  const html = fs.readFileSync(path.join(__dirname, "..", "newtab.html"), "utf8");
  const js = fs.readFileSync(path.join(__dirname, "..", "newtab.js"), "utf8");

  // Defaults: a light veil, lighter glass blur and dim than v0.14.
  const defaults = core.DEFAULT_SETTINGS;
  assert.equal(defaults.sceneVeil, core.DEFAULT_SCENE_VEIL);
  assert.ok(defaults.sceneVeil >= 10 && defaults.sceneVeil <= 30, "默认遮罩为低强度");
  assert.ok(defaults.glassBlur < 26, "玻璃模糊更克制");
  assert.ok(defaults.sceneDim < 22, "背景压暗更克制");
  assert.equal(defaults.showSeconds, false);

  // Slider: 0–60% and the same range in core LIMITS.
  assert.match(html, /id="scene-veil"[^>]*type="range"[^>]*min="0"[^>]*max="60"/);
  assert.match(html, /<label[^>]*for="scene-veil"[\s\S]*?背景遮罩强度/);
  assert.equal(core.LIMITS.minVeil, 0);
  assert.equal(core.LIMITS.maxVeil, 60);
  assert.equal(core.normalizeSettings({ sceneVeil: -5 }).sceneVeil, 0);
  assert.equal(core.normalizeSettings({ sceneVeil: 200 }).sceneVeil, 60);
  assert.equal(core.normalizeSettings({ sceneVeil: "x" }).sceneVeil, core.DEFAULT_SCENE_VEIL);
  assert.equal(core.normalizeSettings({ sceneVeil: 35 }).sceneVeil, 35);

  // 0% completely hides the shade; the veil variable drives .scene-shade opacity.
  const shadeRule = css.slice(css.indexOf(".scene-shade {"), css.indexOf("}", css.indexOf(".scene-shade {")));
  assert.match(shadeRule, /var\(--scene-veil-grad\)/);
  assert.match(shadeRule, /opacity:\s*var\(--scene-veil-alpha\)/);
  assert.ok(css.includes('html[data-scene-veil="0"] .scene-shade'));
  // The old full-screen vignette / multi-layer darkening is gone from every
  // scene type: photo, anime and live all share the edge-only gradient.
  for (const type of ["photo", "anime", "live"]) {
    const start = css.indexOf('html[data-scene-type="' + type + '"] .scene-shade {');
    assert.ok(start >= 0, type + " shade rule");
    const block = css.slice(start, css.indexOf("}", start));
    assert.match(block, /var\(--scene-veil-grad\)/);
    assert.ok(!/radial-gradient/.test(block), type + " should not have a centre vignette");
  }
  // Every built-in scene defines its own edge gradient and lighter veil stops.
  for (const [key] of Object.entries(core.SCENES)) {
    const vars = readSceneVars(css, key);
    assert.ok(vars["scene-veil-grad"], `${key}: missing edge veil gradient`);
    assert.match(vars["scene-veil-grad"], /180deg/);
    if (vars["veil-1"] !== undefined) {
      const veils = [1, 2, 3, 4, 5, 6].map((n) => Number(vars["veil-" + n]));
      assert.ok(veils.every((v) => v >= 0.02 && v <= 0.45), `${key}: veil stops should be light`);
    }
  }
  // The hero reading veil is reduced (no longer a heavy radial ellipse).
  const heroBefore = css.slice(css.indexOf(".hero::before {"), css.indexOf("}", css.indexOf(".hero::before {")));
  assert.ok(!/radial-gradient/.test(heroBefore), "hero veil should not be a radial dark ellipse");
  // v0.15.2: the hero wash is fully removed — no extra full-screen rectangle
  // over the artwork, so the background stays crisp.
  assert.match(heroBefore, /background:\s*none/);
  assert.match(heroBefore, /opacity:\s*0\b/);
  // No scene-level blur: the wallpaper and video are never filtered.
  assert.ok(!/\.scene\s*\{[^}]*filter:\s*blur/.test(css), "wallpaper itself must stay sharp");
  assert.ok(!/\.scene-video\s*\{[^}]*filter:\s*blur/.test(css), "video itself must stay sharp");
  // Glass cards keep a restrained backdrop-filter.
  const searchRule = css.slice(css.indexOf(".search-shell {"), css.indexOf("}", css.indexOf(".search-shell {")));
  assert.match(searchRule, /backdrop-filter:\s*blur\(/);
  assert.ok(!/backdrop-filter:\s*blur\((?:var\(--glass-blur\)|calc\(var\(--glass-blur\) \* 1\.)/.test(searchRule), "card blur runs below full glassBlur");
  // The page wires the slider and the veil variable.
  assert.ok(js.includes("--scene-veil-alpha"));
  assert.ok(js.includes("sceneVeil"));
  assert.ok(html.includes('data-scene-veil') === false, "veil attribute is set by JS, not static");
});

test("v0.15 migrates old settings losslessly to version 5", () => {
  // v4 settings written by v0.14 with its old untouched defaults move to the
  // lighter v0.15 defaults.
  const v4Legacy = core.normalizeSettings({
    version: 4,
    engine: "google",
    scene: "anime-sky",
    backgroundMode: "scene",
    showClock: true,
    use24Hour: false,
    showShortcuts: true,
    showQuote: true,
    showLunar: true,
    showNotes: true,
    glassBlur: 26,
    sceneDim: 22,
    motion: false,
    searchSuggestions: false,
    searchPrefixes: true,
    shortcutKeys: true,
    rotateWallpaper: true,
    rotateInterval: 60,
    shortcuts: [{ id: "x", title: "Example", url: "https://example.com/" }]
  });
  assert.equal(v4Legacy.version, 5);
  assert.equal(v4Legacy.glassBlur, 20, "old default glassBlur lifted");
  assert.equal(v4Legacy.sceneDim, 12, "old default sceneDim lifted");
  assert.equal(v4Legacy.sceneVeil, core.DEFAULT_SCENE_VEIL, "new veil default");
  // Every user choice from v0.14 survives.
  assert.equal(v4Legacy.engine, "google");
  assert.equal(v4Legacy.scene, "anime-sky");
  assert.equal(v4Legacy.use24Hour, false);
  assert.equal(v4Legacy.showNotes, true);
  assert.equal(v4Legacy.motion, false);
  assert.equal(v4Legacy.searchSuggestions, false);
  assert.equal(v4Legacy.rotateWallpaper, true);
  assert.equal(v4Legacy.rotateInterval, 60);
  assert.equal(v4Legacy.showSeconds, false, "seconds default off");
  assert.equal(v4Legacy.rotateFavoritesOnly, false);
  assert.deepEqual(v4Legacy.scenes, []);
  assert.equal(v4Legacy.shortcuts.length, 1);
  assert.equal(v4Legacy.shortcuts[0].url, "https://example.com/");

  // Untouched v0–v3 defaults keep working.
  const v1 = core.normalizeSettings({ version: 1, scene: "aurora" });
  assert.equal(v1.scene, "winter");
  assert.equal(v1.version, 5);
  // A user who raised the numbers explicitly (v5) keeps them.
  const custom = core.normalizeSettings({ version: 5, glassBlur: 26, sceneDim: 22 });
  assert.equal(custom.glassBlur, 26);
  assert.equal(custom.sceneDim, 22);
  // v4 with a non-default value other than the old defaults is preserved.
  const tuned = core.normalizeSettings({ version: 4, glassBlur: 30, sceneDim: 40 });
  assert.equal(tuned.glassBlur, 30);
  assert.equal(tuned.sceneDim, 40);
  // New fields normalize: favorites dedupe, unknown ids dropped, order is built-in order.
  const favs = core.normalizeSettings({ scenes: ["winter", "anime-girl", "winter", "nope", "anime-girl2", 42], rotateFavoritesOnly: true });
  assert.deepEqual(favs.scenes, ["winter", "anime-girl", "anime-girl2"]);
  assert.equal(favs.rotateFavoritesOnly, true);
  // Round trip through export / import keeps the new fields.
  const payload = core.createExportPayload({ sceneVeil: 40, showSeconds: true, scenes: ["winter"], rotateFavoritesOnly: true });
  const back = core.parseImportPayload(JSON.stringify(payload));
  assert.equal(back.ok, true);
  assert.equal(back.settings.sceneVeil, 40);
  assert.equal(back.settings.showSeconds, true);
  assert.deepEqual(back.settings.scenes, ["winter"]);
  assert.equal(back.settings.rotateFavoritesOnly, true);
});

test("v0.15 favourite scenes drive the cycle and the favourites-only rotation", () => {
  const settings = { scenes: ["anime-girl", "winter", "mist"] };
  // getSceneCycle keeps built-in order for the favourites, and falls back to
  // every scene when favouritesOnly is off or the list is empty.
  assert.deepEqual(core.getSceneCycle(settings, {}), Object.keys(core.SCENES));
  assert.deepEqual(core.getSceneCycle(settings, { favoritesOnly: true }), ["winter", "mist", "anime-girl"]);
  assert.deepEqual(core.getSceneCycle({ scenes: [] }, { favoritesOnly: true }), Object.keys(core.SCENES));
  // Next scene: continues after the current one, wraps, and starts from the
  // first scene when a custom background is active.
  assert.equal(core.getNextScene("winter", settings, { favoritesOnly: true }), "mist");
  assert.equal(core.getNextScene("mist", settings, { favoritesOnly: true }), "anime-girl");
  assert.equal(core.getNextScene("anime-girl", settings, { favoritesOnly: true }), "winter");
  assert.equal(core.getNextScene("forest", settings, { favoritesOnly: true }), "winter");
  assert.equal(core.getNextScene("winter", { scenes: ["mist"], backgroundMode: "custom" }, { favoritesOnly: true }), "mist");
  assert.equal(core.getNextScene("anime-sky", {}, { favoritesOnly: false }), "jiangnan");
  // toggleFavoriteScene adds/removes and keeps built-in order.
  let list = [];
  list = core.toggleFavoriteScene(list, "anime-girl2");
  list = core.toggleFavoriteScene(list, "winter");
  list = core.toggleFavoriteScene(list, "winter"); // off
  assert.deepEqual(list, ["anime-girl2"]);
  list = core.toggleFavoriteScene(list, "anime-girl");
  assert.deepEqual(list, ["anime-girl", "anime-girl2"]);
  assert.deepEqual(core.toggleFavoriteScene(list, "not-a-scene"), ["anime-girl", "anime-girl2"]);
  // Cap at maxFavorites.
  let many = [];
  const pool = Object.keys(core.SCENES);
  // v0.15.1: there are now more scenes than maxFavorites, so the cap loop takes
  // the first maxFavorites scenes and the extra one must be rejected.
  const cap = Math.min(core.LIMITS.maxFavorites, pool.length - 1);
  assert.ok(pool.length > core.LIMITS.maxFavorites, "more scenes than the favourite cap");
  for (let i = 0; i < cap; i += 1) many = core.toggleFavoriteScene(many, pool[i]);
  assert.equal(many.length, core.LIMITS.maxFavorites);
  assert.equal(core.toggleFavoriteScene(many, pool[pool.length - 1]).length, core.LIMITS.maxFavorites);
});

test("v0.15 clock seconds, custom video validation and history deletion helpers", () => {
  // Clock seconds: rawSeconds always present, formatted only when asked.
  const date = new Date(2026, 0, 1, 15, 7, 9);
  const plain = core.getClockParts(date, true, false);
  assert.equal(plain.main, "15:07");
  assert.equal(plain.seconds, "");
  assert.equal(plain.rawSeconds, "09");
  const withSeconds = core.getClockParts(date, true, true);
  assert.equal(withSeconds.main, "15:07");
  assert.equal(withSeconds.seconds, "09");
  assert.equal(withSeconds.rawSeconds, "09");
  const afternoon = core.getClockParts(date, false, true);
  assert.equal(afternoon.main, "3:07");
  assert.equal(afternoon.period, "下午");
  assert.equal(afternoon.seconds, "09");
  // Midnight 12-hour with seconds.
  const midnight = core.getClockParts(new Date(2026, 0, 1, 0, 0, 5), false, true);
  assert.equal(midnight.main, "12:00");
  assert.equal(midnight.period, "上午");
  assert.equal(midnight.seconds, "05");

  // Custom video file validation: MP4/WebM only, size cap, empty files.
  assert.equal(core.LIMITS.maxVideoBytes, 48 * 1024 * 1024);
  assert.deepEqual(core.VIDEO_TYPES, ["video/mp4", "video/webm"]);
  assert.equal(core.validateVideoFile(null).ok, false);
  assert.equal(core.validateVideoFile({ name: "a.gif", type: "image/gif", size: 1000 }).ok, false);
  assert.equal(core.validateVideoFile({ name: "a.mp4", type: "", size: 1000 }).ok, true);
  assert.equal(core.validateVideoFile({ name: "a.mp4", type: "video/mp4", size: 1000 }).type, "video/mp4");
  assert.equal(core.validateVideoFile({ name: "a.webm", type: "video/webm", size: 1000 }).type, "video/webm");
  const tooBig = core.validateVideoFile({ name: "a.mp4", type: "video/mp4", size: core.LIMITS.maxVideoBytes + 1 });
  assert.equal(tooBig.ok, false);
  assert.match(tooBig.error, /48 MB/);
  assert.equal(core.validateVideoFile({ name: "a.mp4", type: "video/mp4", size: 0 }).ok, false);

  // History deletion: single entry (case-insensitive, normalised) and clear.
  const history = ["Python 教程", "天气", "日本 旅游", "天气"];
  const withoutWeather = suggest.removeQuery(history, "  天气 ");
  assert.deepEqual(withoutWeather, ["Python 教程", "日本 旅游"]);
  assert.deepEqual(suggest.removeQuery(history, "python  教程"), ["天气", "日本 旅游", "天气"]);
  // An unknown entry removes nothing: every copy (including both "天气") stays.
  assert.deepEqual(suggest.removeQuery(history, "不存在"), ["Python 教程", "天气", "日本 旅游", "天气"]);
  assert.deepEqual(history, ["Python 教程", "天气", "日本 旅游", "天气"], "input is not mutated");
  assert.deepEqual(suggest.clearHistory(history), []);
  assert.equal(history.length, 4, "clearHistory does not mutate");

  // Shortcut help content is available for the help panel.
  assert.ok(Array.isArray(core.SHORTCUT_HELP.focus) && core.SHORTCUT_HELP.focus.length >= 3);
  assert.ok(core.SHORTCUT_HELP.focus.some((item) => item.keys.includes("/")));
  assert.ok(core.SHORTCUT_HELP.focus.some((item) => item.keys.includes("?")));
  assert.ok(core.SHORTCUT_HELP.search.some((item) => item.keys.includes("Enter")));
});

test("v0.15 markup and CSS cover subject scenes, custom video, history list, help and favourites", () => {
  const root = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(root, "newtab.html"), "utf8");
  const css = fs.readFileSync(path.join(root, "newtab.css"), "utf8");
  const js = fs.readFileSync(path.join(root, "newtab.js"), "utf8");
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));

  // Manifest stays storage-only, version bumped.
  assert.equal(manifest.version, "0.15.2");
  assert.deepEqual(manifest.permissions, ["storage"]);
  assert.equal(manifest.host_permissions, undefined);

  // Character close-up layout hooks.
  assert.ok(css.includes('html[data-subject="on"] .hero'));
  assert.ok(css.includes('html[data-subject="on"] .stage > .quote-block'));
  // v0.15.2: the composition stays centred on every scene; the subject flag
  // no longer shifts the hero block sideways (only the old comment mentions
  // the removed rule).
  assert.ok(
    !/^\s*margin-left:\s*clamp\(8px, 5vw, 96px\)/m.test(css),
    "hero must stay centred"
  );
  assert.ok(!/html\[data-subject="on"\] \.stage[^}]*margin-left:\s*clamp/m.test(css));
  assert.ok(js.includes('root.dataset.subject = core.isSubjectScene(settings.scene) ? "on" : "off"'));
  // The quote card stays compact and low on subject scenes (never full width).
  const subjectQuote = css.slice(css.indexOf('html[data-subject="on"] .stage > .quote-block {'), css.indexOf("}", css.indexOf('html[data-subject="on"] .stage > .quote-block {')));
  assert.match(subjectQuote, /width:\s*min\(100%,\s*400px\)/);
  assert.match(subjectQuote, /margin-right:\s*auto/);

  // Custom video card + upload input + the shared video element gets the class.
  assert.ok(html.includes('id="custom-video-upload"'));
  assert.ok(html.includes('id="custom-video-input"'));
  assert.match(html, /id="custom-video-input"[^>]*accept="video\/mp4,video\/webm/);
  assert.ok(js.includes("has-custom-video"));
  assert.ok(js.includes("VIDEO_WALLPAPER_ID"));
  assert.ok(css.includes("body.has-custom-video .scene-video.is-custom.is-active"));

  // Veil slider + seconds switch + favourites toggle markup.
  assert.ok(html.includes('id="scene-veil"'));
  assert.ok(html.includes('id="toggle-seconds"'));
  assert.ok(html.includes('id="toggle-favorites-only"'));
  assert.ok(html.includes('id="toggle-rotate-favorites"'));
  assert.ok(html.includes('id="clock-seconds"'));

  // Help dialog and its triggers (topbar button + settings button + ? key).
  assert.ok(html.includes('id="help-dialog"'));
  assert.ok(html.includes('id="open-help"'));
  assert.ok(html.includes('id="open-help-from-settings"'));
  assert.ok(js.includes('event.key === "?"'));
  assert.ok(js.includes("core.SHORTCUT_HELP"));

  // History list with per-entry delete + clear.
  assert.ok(html.includes('id="history-list"'));
  assert.ok(js.includes("suggest.removeQuery"));
  assert.ok(js.includes("history-item-delete"));
  assert.ok(js.includes("search-suggestion-delete"));

  // Favourites star on tiles and in the cycle / rotation.
  assert.ok(js.includes("createFavoriteButton"));
  assert.ok(js.includes("core.getNextScene"));
  assert.ok(css.includes(".scene-fav[aria-pressed=\"true\"]"));

  // The bundled 蝶影 videos are referenced by the page through core.SCENES.
  assert.equal(core.getSceneVideo("anime-girl"), "assets/wallpapers/anime-girl.mp4");
  assert.equal(core.getSceneVideo("anime-girl2"), "assets/wallpapers/anime-girl2.mp4");
  assert.ok(js.includes("core.getSceneVideo(sceneKey)"));
  // Preview video thumbnails are reused for the new video scenes too.
  assert.ok(js.includes("createVideoThumbPreview(key, scene, thumb)"));

  // v0.15.2: 「流畅模式」 defaults on and is wired end to end.
  assert.equal(core.DEFAULT_SETTINGS.smoothMode, true);
  assert.equal(core.normalizeSettings({}).smoothMode, true);
  assert.equal(core.normalizeSettings({ smoothMode: false }).smoothMode, false);
  assert.match(html, /id="toggle-smooth"[^>]*checked/);
  assert.ok(js.includes("function applySmoothMode"));
  assert.ok(js.includes('root.dataset.smooth = settings.smoothMode'));
  assert.ok(js.includes("function isVideoSceneActive"));
  assert.ok(js.includes("root.dataset.videoScene"));
  assert.ok(js.includes("els.toggleSmooth.addEventListener"));
  // The flag is applied at first paint and on every state apply (not only on
  // the settings toggle), so smooth mode is on from the very first frame.
  assert.ok(js.includes("applySmoothMode();\n    root.style.setProperty"), "applyState sets smooth mode");
  assert.ok(js.includes("root.dataset.subject = core.isSubjectScene(settings.scene) ? \"on\" : \"off\";\n    applySmoothMode();"), "first paint sets smooth mode");
  // Smooth mode and video scenes drop the glass blur; no blur is ever applied
  // to the wallpaper / video itself.
  assert.match(css, /html\[data-smooth="on"\][^{]*\{[^}]*backdrop-filter:\s*none/s);
  assert.match(css, /html\[data-video-scene="on"\][^{]*\{[^}]*backdrop-filter:\s*none/s);
  assert.ok(!/\.scene\s*\{[^}]*filter:\s*blur/.test(css));
  assert.ok(!/\.scene-video\s*\{[^}]*filter:\s*blur/.test(css));
  // Video scenes turn the Canvas particle layer off entirely.
  assert.ok(css.includes('html[data-video-scene="on"] .anime-canvas'));
  // v0.15.2: no full-screen rectangle mask over the artwork.
  const shadeRuleV2 = css.slice(css.indexOf(".scene-shade {"), css.indexOf("}", css.indexOf(".scene-shade {")));
  assert.match(shadeRuleV2, /background:\s*var\(--scene-veil-grad\)/);
  assert.ok(
    !/rgba\(3, 6, 17[^\n]*\)\s*;/.test(shadeRuleV2.replace(/\/\*[\s\S]*?\*\//g, "")),
    "scene-shade must not carry a full-screen dim block"
  );
  const heroRule = css.slice(css.indexOf(".hero::before {"), css.indexOf("}", css.indexOf(".hero::before {")));
  assert.match(heroRule, /background:\s*none/);
  assert.match(heroRule, /opacity:\s*0\b/);
  // v0.15.2: the subtitle stays centred on every scene (no left shift).
  // (margin-left: auto keeps the block centred; any other value would shift it.)
  const subjectHero = css.slice(
    css.indexOf('html[data-subject="on"] .hero {'),
    css.indexOf("}", css.indexOf('html[data-subject="on"] .hero {'))
  );
  const heroLeft = /margin-left:\s*([^;]+);/.exec(subjectHero);
  assert.ok(!heroLeft || heroLeft[1].trim() === "auto", "hero must stay centred");
  const cssNoComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/margin-left:\s*clamp\(8px, 5vw, 96px\)/.test(cssNoComments));

  // Butterfly fallback fx draw in the VM harness (canvas 640x360).
  for (const key of ["butterfly", "butterfly-night"]) {
    const { api, state } = loadAnimeFxHarness();
    const fx = api.createAnimeFx({
      width: 0,
      height: 0,
      dataset: {},
      style: {},
      getContext: () => makeFakeCanvasContext(state.log),
      getBoundingClientRect: () => ({ width: 640, height: 360 })
    });
    state.hidden = false;
    fx.setScene(key);
    assert.equal(fx.getScene(), key);
    assert.equal(fx.getState().state, "playing");
    assert.ok(state.frames.length > 0, `${key}: loop should be scheduled`);
    let clock = 1000;
    const step = (ms) => {
      clock += ms;
      const fn = state.frames.shift();
      assert.ok(fn, `${key}: no frame scheduled`);
      fn(clock);
    };
    step(0);
    step(40);
    const drawn = state.log.filter((entry) => entry.op === "drawImage");
    assert.ok(drawn.length >= 10, `${key}: expected a sprinkle of motes, got ${drawn.length}`);
    assert.ok(drawn.every((entry) => entry.args[3] > 0 && entry.args[4] > 0), `${key}: sprite sizes positive`);
    state.motionReduce = true;
    fx.setMotion(true);
    assert.equal(fx.getState().state, "static");
    fx.destroy();
  }
});

/* ------------------------------------------------------------------ */
/* v0.15.1: 「岁末」 suimo — 中式 group, curated fx, reserved video       */
/* ------------------------------------------------------------------ */

test("v0.15.1 registers 岁末 in the 中式 group, cycle, favourites and reserved video", () => {
  const root = path.join(__dirname, "..");
  const css = fs.readFileSync(path.join(root, "newtab.css"), "utf8");
  const js = fs.readFileSync(path.join(root, "newtab.js"), "utf8");
  const scene = core.SCENES.suimo;
  assert.ok(scene, "missing suimo scene");
  assert.equal(scene.name, "岁末");
  assert.equal(scene.image, "assets/wallpapers/suimo.webp");
  assert.equal(scene.preview, 'url("assets/wallpapers/suimo-thumb.webp")');
  // Reserved video path: suimo.mp4 ships with the extension now (1280x720
  // H.264 loop); if the file is later removed the page falls back to the still
  // + Canvas fx after the video element's `error`.
  assert.equal(scene.video, "assets/wallpapers/suimo.mp4");
  assert.equal(core.getSceneVideo("suimo"), "assets/wallpapers/suimo.mp4");
  const suimoMp4 = path.join(root, scene.video);
  if (fs.existsSync(suimoMp4)) {
    const mp4 = fs.readFileSync(suimoMp4);
    assert.equal(mp4.subarray(4, 8).toString("ascii"), "ftyp", "suimo.mp4 should be an mp4");
    assert.ok(mp4.length > 200 * 1024, "suimo.mp4 should be a real loop");
    assert.equal(core.hasSceneVideo("suimo"), true);
  } else {
    assert.equal(core.hasSceneVideo("suimo"), false);
  }
  assert.equal(core.getSceneGroup("suimo"), "chinese");
  // It runs the Canvas fx pipeline (落雪 / 灯笼暖光 / 烟花微光) through its own
  // `suimo` effect key and keeps the anime type so canvas + video rules apply.
  assert.equal(scene.anime, "suimo");
  assert.equal(require("../lib/anime-fx.js").hasEffect(scene.anime), true);
  assert.equal(core.getSceneType("suimo"), "anime");
  assert.equal(core.isSubjectScene("suimo"), false);
  // Old settings unchanged, new scene id round-trips through export/import.
  assert.equal(core.normalizeSettings({ version: 4, scene: "suimo" }).scene, "suimo");
  assert.equal(core.parseImportPayload(core.createExportPayload({ scene: "suimo" })).settings.scene, "suimo");
  // Cycle / favourites reach it right after 蝶影夜.
  const keys = Object.keys(core.SCENES);
  assert.equal(keys[keys.length - 1], "suimo");
  assert.equal(core.getNextScene("anime-girl2", {}, {}), "suimo");
  assert.equal(core.getNextScene("suimo", {}, {}), "winter");
  // Favourites keep built-in order: 雪湖 comes first, so 岁末 wraps back to it.
  assert.deepEqual(core.getSceneCycle({ scenes: ["suimo", "winter"] }, { favoritesOnly: true }), ["winter", "suimo"]);
  assert.equal(core.getNextScene("anime-girl2", { scenes: ["suimo", "winter"] }, { favoritesOnly: true }), "winter");
  assert.equal(core.getNextScene("winter", { scenes: ["suimo", "winter"] }, { favoritesOnly: true }), "suimo");

  // Assets ship locally as WebP (still + 480px thumb).
  for (const file of [scene.image, "assets/wallpapers/suimo-thumb.webp"]) {
    const full = path.join(root, file);
    assert.ok(fs.existsSync(full), `missing ${file}`);
    const head = fs.readFileSync(full).subarray(0, 12).toString("ascii");
    assert.equal(head.slice(0, 4), "RIFF");
    assert.equal(head.slice(8, 12), "WEBP");
  }

  // CSS: per-scene block with edge veil, photo, drift and a dedicated shade
  // rule; the 中式 grid rule exists so the settings group renders.
  const vars = readSceneVars(css, "suimo");
  assert.equal(vars["scene-photo"], 'url("assets/wallpapers/suimo.webp")');
  assert.match(vars["scene-veil-grad"], /180deg/);
  const veils = [1, 2, 3, 4, 5, 6].map((n) => Number(vars["veil-" + n]));
  assert.ok(veils.every((v) => v >= 0.02 && v <= 0.45), "veil stops stay light");
  assert.ok(Number(vars["photo-duration"].replace("s", "")) >= 50);
  assert.ok(Number(vars["scene-drift-scale"]) > 1.04);
  const shadeStart = css.indexOf('html[data-scene="suimo"][data-scene-type="anime"] .scene-shade {');
  assert.ok(shadeStart >= 0, "missing suimo scene-shade rule");
  const shadeBlock = css.slice(shadeStart, css.indexOf("}", shadeStart));
  assert.match(shadeBlock, /var\(--scene-veil-grad\)/);
  assert.ok(/\.scene-grid--chinese\s*\{[^}]*repeat\(4,\s*minmax\(0,\s*1fr\)\)/.test(css), "missing .scene-grid--chinese rule");

  // newtab.js: 中式 group, tile class, video source and favourite star wiring.
  assert.ok(js.includes('title: "中式"'), "中式 group title");
  assert.ok(js.includes('scenesInGroup("chinese")'), "中式 group uses getSceneGroup");
  assert.ok(js.includes("scene-tile--chinese"), "suimo tile class");
  assert.ok(js.includes("sceneVideoSource("), "video source helper for chinese scenes");
  assert.ok(js.includes("createFavoriteButton"), "favourite star reused on every tile");

  // Curated suimo fx draws snow, lantern glow and fireworks in the VM
  // harness, and honours reduced motion + hidden pages.
  const { api, state } = loadAnimeFxHarness();
  const fx = api.createAnimeFx({
    width: 0,
    height: 0,
    dataset: {},
    style: {},
    getContext: () => makeFakeCanvasContext(state.log),
    getBoundingClientRect: () => ({ width: 640, height: 360 })
  });
  state.hidden = false;
  fx.setScene("suimo");
  assert.equal(fx.getScene(), "suimo");
  assert.equal(fx.getState().state, "playing");
  let clock = 1000;
  const step = (ms) => {
    clock += ms;
    const fn = state.frames.shift();
    assert.ok(fn, "suimo: no frame scheduled");
    fn(clock);
  };
  step(0);
  step(40);
  const drawn = state.log.filter((entry) => entry.op === "drawImage");
  // Night halos + fireworks bloom + sparks + lanterns (+ cores) + snow.
  assert.ok(drawn.length >= 90, `suimo: expected snow + lanterns + fireworks, got ${drawn.length}`);
  const sizes = drawn.map((entry) => entry.args[3]);
  assert.ok(sizes.some((w) => w > 100), "large lantern / firework glow sprites");
  assert.ok(sizes.some((w) => w > 0 && w <= 8), "small snow / spark sprites");
  assert.ok(drawn.every((entry) => entry.args[3] > 0 && entry.args[4] > 0), "sprite sizes positive");
  // Snow moves between frames when motion is on.
  const before = fx.getState().elapsed;
  step(40);
  assert.ok(fx.getState().elapsed > before, "elapsed advances");
  state.motionReduce = true;
  fx.setMotion(true);
  assert.equal(fx.getState().state, "static");
  state.motionReduce = false;
  fx.setMotion(true);
  assert.equal(fx.getState().state, "playing");
  state.hidden = true;
  state.visibility.forEach((fn) => fn());
  assert.equal(fx.getState().state, "static");
  state.hidden = false;
  state.visibility.forEach((fn) => fn());
  assert.equal(fx.getState().state, "playing");
  fx.destroy();
});
