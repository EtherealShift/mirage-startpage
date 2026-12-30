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
  assert.equal(settings.version, 4);
  assert.equal(core.SETTINGS_VERSION, 4);
  assert.equal(core.SCENES.winter.name, "雪湖");
  assert.equal(core.SCENES.winter.image, "assets/wallpapers/winter-lake.webp");
  assert.match(core.SCENES.winter.preview, /winter-lake-thumb\.webp/);
  assert.equal(Object.keys(core.SCENES).length, 15);
  assert.equal(settings.glassBlur, 26);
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
  assert.equal(migrated.version, 4);
  assert.equal(core.normalizeSettings({ version: 1, scene: "dawn" }).scene, "dawn");
  assert.equal(core.normalizeSettings({ version: 2, scene: "aurora" }).scene, "aurora");
  assert.equal(core.normalizeSettings({ scene: "aurora" }).scene, "aurora");
});

test("five photo presets, three anime scenes, three live wallpapers and four gradients are available", () => {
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
    "anime-night"
  ]);
  const entries = Object.entries(core.SCENES);
  const photos = entries.filter(([, scene]) => Boolean(scene.image) && !scene.anime);
  const anime = entries.filter(([, scene]) => Boolean(scene.anime));
  const live = entries.filter(([, scene]) => Boolean(scene.live));
  const gradients = entries.filter(([, scene]) => !scene.image && !scene.live);
  assert.equal(photos.length, 5);
  assert.equal(anime.length, 3);
  assert.equal(live.length, 3);
  assert.equal(gradients.length, 4);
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
    assert.ok(Array.from(scene.name).length === 2, `anime scene name should be two Chinese chars: ${key}`);
    assert.ok(/^[\u4e00-\u9fff]{2}$/.test(scene.name), `anime scene name is not pure Chinese: ${key}`);
    assert.equal(core.getSceneType(key), "anime");
    assert.equal(core.getSceneGroup(key), "anime");
    assert.equal(scene.group, "anime");
    assert.ok(scene.anime === "hills" || scene.anime === "coast" || scene.anime === "night", `bad anime fx key: ${key}`);
    assert.ok(fs.existsSync(path.join(__dirname, "..", scene.image)), `missing anime image: ${scene.image}`);
    const preview = /url\("([^"]+)"\)/.exec(scene.preview);
    assert.ok(preview && preview[1].endsWith("-thumb.webp"), `bad anime thumbnail path: ${key}`);
    assert.ok(fs.existsSync(path.join(__dirname, "..", preview[1])), `missing anime thumbnail: ${key}`);
    assert.equal(core.normalizeSettings({ scene: key }).scene, key);
  }
  assert.deepEqual(anime.map(([key]) => key), ["anime-hills", "anime-coast", "anime-night"]);
  assert.deepEqual(anime.map(([, scene]) => scene.anime), ["hills", "coast", "night"]);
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
  assert.deepEqual(core.getClockParts(new Date(2026, 0, 1, 0, 5), true), {
    main: "00:05",
    period: ""
  });
  assert.deepEqual(core.getClockParts(new Date(2026, 0, 1, 0, 5), false), {
    main: "12:05",
    period: "上午"
  });
  assert.deepEqual(core.getClockParts(new Date(2026, 0, 1, 12, 30), false), {
    main: "12:30",
    period: "下午"
  });
  assert.deepEqual(core.getClockParts(new Date(2026, 0, 1, 15, 7), false), {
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

test("anime ambient fx module exposes the three scene effects and a frame-rate controller", () => {
  const fx = require("../lib/anime-fx.js");
  assert.deepEqual(fx.EFFECT_KEYS, ["hills", "coast", "night", "title"]);
  for (const key of ["hills", "coast", "night"]) {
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
