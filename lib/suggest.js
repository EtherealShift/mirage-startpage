(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.MirageSuggest = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // Works both as a CommonJS module (tests) and in the browser (newtab.html),
  // where core.js is loaded before suggest.js. Without core, prefix parsing
  // is simply disabled.
  const coreDep =
    typeof module === "object" && module.exports && typeof require === "function"
      ? require("./core.js")
      : typeof globalThis !== "undefined"
        ? globalThis.MirageCore || null
        : null;
  const ENGINES = coreDep ? coreDep.ENGINES : Object.freeze({});

  const MAX_HISTORY = 16;
  const DEFAULT_LIMIT = 8;
  const MIN_QUERY_LENGTH = 80;

  /**
   * Evergreen, offline-only phrases. They are suggestions, not cached results:
   * the user still chooses when to leave the page for a search engine.
   */
  const CURATED_QUERIES = Object.freeze([
    // 效率与工具
    "在线翻译",
    "中英互译",
    "英文翻译成中文",
    "汉语拼音转换",
    "在线计算器",
    "单位换算",
    "汇率换算",
    "房贷计算器",
    "个税计算器",
    "番茄钟",
    "思维导图",
    "PDF 转 Word",
    "图片压缩",
    "二维码生成",
    "密码生成器",
    "时间戳转换",
    "Base64 编码",
    "JSON 格式化",
    "正则表达式测试",
    "倒计时",
    // 天气与出行
    "天气",
    "天气预报",
    "今天天气",
    "今天星期几",
    "明天天气",
    "明天会下雨吗",
    "未来一周天气",
    "空气质量",
    "附近美食",
    "附近酒店",
    "地图导航",
    "高铁票查询",
    "航班动态",
    "地铁线路图",
    "周末去哪玩",
    "旅游攻略",
    "自驾游路线",
    "行李清单",
    // 学习与语言
    "英语翻译",
    "英语音标",
    "英语语法",
    "英语听力",
    "单词记忆方法",
    "雅思备考",
    "托福备考",
    "四六级成绩查询",
    "普通话测试",
    "诗词名句",
    "古诗文网",
    "成语大全",
    "近义词",
    "反义词",
    "标点符号用法",
    "论文查重",
    "文献检索",
    // 编程开发
    "Python 教程",
    "Python 下载",
    "Python 列表推导式",
    "Python 虚拟环境",
    "JavaScript 教程",
    "JavaScript 数组去重",
    "TypeScript 教程",
    "HTML 教程",
    "CSS 教程",
    "CSS 居中",
    "CSS 毛玻璃",
    "React 教程",
    "React useEffect",
    "Vue 教程",
    "Node.js 教程",
    "Git 教程",
    "git 撤销 commit",
    "GitHub",
    "GitHub Actions",
    "Docker 教程",
    "Docker 常用命令",
    "Linux 常用命令",
    "SQL 教程",
    "正则表达式",
    "Chrome 扩展开发",
    "Manifest V3",
    "WebGL 教程",
    "Canvas 动画",
    "requestAnimationFrame",
    "npm 镜像源",
    "Web 性能优化",
    "REST API 设计",
    // AI 与效率
    "DeepSeek",
    "ChatGPT",
    "Claude",
    "提示词工程",
    "AI 写作",
    "AI 绘画",
    "大模型是什么",
    // 设计与创意
    "配色方案",
    "渐变色生成",
    "免费字体",
    "图标下载",
    "Unsplash 壁纸",
    "Lorem Picsum",
    "毛玻璃效果",
    "海报设计",
    "PPT 模板",
    "照片调色",
    "星座运势",
    "星穹铁道",
    "极光形成原因",
    "极光壁纸",
    // 生活与美食
    "番茄炒蛋做法",
    "红烧肉做法",
    "空气炸锅食谱",
    "咖啡怎么冲",
    "奶茶做法",
    "低卡食谱",
    "早餐吃什么",
    "附近超市",
    "快递查询",
    "垃圾分类",
    // 健康与运动
    "BMI 计算",
    "体重指数",
    "卡路里计算",
    "睡眠时间计算",
    "颈椎放松",
    "肩颈拉伸",
    "跑步配速计算",
    "喝水提醒",
    "视力保护",
    "久坐拉伸",
    // 文化娱乐
    "豆瓣高分电影",
    "电影推荐",
    "好听的歌",
    "英文歌推荐",
    "综艺推荐",
    "纪录片推荐",
    "生日祝福语",
    "朋友圈文案",
    "新年祝福语",
    "博物馆预约",
    "展览推荐",
    "书店推荐",
    // 常用站点
    "知乎",
    "哔哩哔哩",
    "微博",
    "豆瓣",
    "小红书",
    "淘宝",
    "京东",
    "百度",
    "Google 翻译",
    "Microsoft Learn",
    "MDN Web Docs",
    "Stack Overflow",
    "掘金",
    "CSDN"
  ]);

  const CJK_PATTERN = /[\u3400-\u9fff]/u;
  const QUESTION_OR_INTENT_PATTERN =
    /(是什么|什么意思|怎么|如何|为什么|什么|哪|吗|呢|？|\?|教程|下载|官网|意思|读音|翻译|推荐|做法|区别|查询|计算|测试|转换|生成|压缩|格式化|入门)/u;

  function normalizeText(value) {
    if (typeof value !== "string") return "";
    return value.replace(/\s+/g, " ").trim().slice(0, MIN_QUERY_LENGTH);
  }

  function normalizeHistory(raw) {
    const list = [];
    const seen = new Set();
    for (const item of Array.isArray(raw) ? raw : []) {
      const text = normalizeText(item);
      if (!text) continue;
      const key = text.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(text);
      if (list.length >= MAX_HISTORY) break;
    }
    return list;
  }

  function rememberQuery(history, query) {
    const text = normalizeText(query);
    if (!text) return normalizeHistory(history);
    return normalizeHistory([text, ...(Array.isArray(history) ? history : [])]);
  }

  // Match the stored spelling rules without changing unrelated entries.
  function removeQuery(history, query) {
    const list = Array.isArray(history) ? history : [];
    const needle = normalizeText(query).toLowerCase();
    if (!needle) return list.slice();
    return list.filter((item) => normalizeText(item).toLowerCase() !== needle);
  }

  function clearHistory() {
    return [];
  }

  function lower(value) {
    return String(value || "").toLowerCase();
  }

  function rankMatches(entries, haystack, query, limit) {
    const prefix = [];
    const contains = [];
    const seen = new Set();
    const add = (entry, bucket) => {
      const text = normalizeText(entry);
      if (!text || seen.has(text.toLowerCase())) return;
      seen.add(text.toLowerCase());
      bucket.push(entry);
    };
    for (const entry of entries) {
      const value = haystack(entry);
      if (value.startsWith(query)) add(entry, prefix);
      else if (query.length >= 2 && value.includes(query)) add(entry, contains);
      if (prefix.length >= limit) break;
    }
    return prefix.concat(contains).slice(0, limit);
  }

  function generatedCandidates(query) {
    const out = [];
    const push = (text) => {
      const value = normalizeText(text);
      if (value) out.push({ text: value, kind: "generated", hint: "猜你想搜" });
    };

    if (CJK_PATTERN.test(query)) {
      const latin = /[A-Za-z][A-Za-z0-9.+#_-]{1,23}/.exec(query);
      if (latin) {
        const base = latin[0];
        push(base + " 教程");
        push(base + " 入门");
        push(base + " 学习路线");
        push(base + " 是什么");
        return out;
      }
      if (/(怎么|怎样)$/u.test(query) && query.length >= 3) {
        push(query + "办");
        push(query + "解决");
        return out;
      }
      const learning = /^(?:如何|怎么|怎样)(?:学习|学|提高|练习|练|入门)(.+)$/u.exec(query);
      if (learning) {
        const topic = learning[1].trim();
        if (topic && topic.length <= 12 && !/\s/.test(topic)) {
          push(topic + " 教程");
          push(topic + " 入门");
          push(topic + " 学习路线");
          push(topic + " 是什么");
          return out;
        }
      }
      const shortTerm =
        query.length <= 12 &&
        !/\s/.test(query) &&
        !QUESTION_OR_INTENT_PATTERN.test(query);
      if (shortTerm) {
        push(query + "是什么");
        push(query + "怎么读");
        push(query + "怎么样");
        if (query.length <= 6) push(query + "的拼音");
      }
      return out;
    }

    if (/^how to\s+/i.test(query)) {
      push(query + " step by step");
      push(query + " for beginners");
      return out;
    }
    if (
      /^[A-Za-z0-9][A-Za-z0-9.+#_ -]{0,39}$/.test(query) &&
      !/\b(?:how|what|why|when|where|who|which|can|is|are|does|do|should|could|would)\b/i.test(
        query
      )
    ) {
      if (query.length >= 2) {
        push(query + " tutorial");
        push(query + " documentation");
        push(query + " examples");
        push(query + " download");
      } else {
        push(query + " tutorial");
        push(query + " documentation");
      }
    }
    return out;
  }

  function matchShortcuts(shortcuts, needle) {
    return shortcuts
      .filter((shortcut) => shortcut && typeof shortcut.title === "string" && typeof shortcut.url === "string")
      .map((shortcut) => {
        let host = "";
        try {
          host = new URL(shortcut.url).hostname.replace(/^www\./i, "");
        } catch {
          host = "";
        }
        return { title: shortcut.title, url: shortcut.url, host };
      })
      .filter(
        (shortcut) =>
          lower(shortcut.title).includes(needle) ||
          (needle.length >= 2 && lower(shortcut.host).includes(needle))
      )
      .sort((a, b) => {
        const aPrefix = lower(a.title).startsWith(needle) ? 0 : 1;
        const bPrefix = lower(b.title).startsWith(needle) ? 0 : 1;
        return aPrefix - bPrefix;
      });
  }

  /**
   * Splits a leading search-engine shortcut ("g 关键词") off the query.
   * `parsePrefix` is core.parseSearchPrefix (passed in, or the engine lookup
   * falls back to the bundled core). When the input has no prefix the whole
   * query is returned and `prefix` stays null.
   */
  function splitPrefix(rawQuery, parsePrefix) {
    const raw = typeof rawQuery === "string" ? rawQuery : "";
    const parse = typeof parsePrefix === "function" ? parsePrefix : coreDep && coreDep.parseSearchPrefix;
    if (!parse) return { query: raw, prefix: null };
    const parsed = parse(raw);
    if (!parsed) return { query: raw, prefix: null };
    return { query: parsed.query, prefix: parsed };
  }

  /**
   * Builds a ranked, de-duplicated list of local suggestions.
   * Returned objects have: { text, kind, hint?, url?, engine?, prefix? }.
   * "g 关键词" / "b 天气" / "d python" are split into an explicit engine
   * prefix plus the typed query; matching rows then carry a hint naming the
   * engine so the user can see the prefix took effect.
   */
  function generateSuggestions(rawQuery, options = {}) {
    const split = splitPrefix(rawQuery, options.parsePrefix);
    const prefix = split.prefix;
    const query = normalizeText(split.query);
    const prefixEngine = prefix && prefix.engine ? ENGINES[prefix.engine] || null : null;
    const limit = Math.max(
      1,
      Math.min(12, Number.isFinite(options.limit) ? Math.floor(options.limit) : DEFAULT_LIMIT)
    );
    if (!query) return [];
    const needle = lower(query);
    const history = normalizeHistory(options.history);
    const shortcuts = Array.isArray(options.shortcuts) ? options.shortcuts : [];
    const suggestions = [];
    const seen = new Set();

    const add = (item) => {
      if (!item || typeof item.text !== "string") return false;
      const text = normalizeText(item.text);
      if (!text) return false;
      const key = text.toLowerCase();
      if (item.kind === "generated" && key === needle) return false;
      if (seen.has(key)) return false;
      seen.add(key);
      const extra = {};
      if (item.hint) extra.hint = item.hint;
      if (item.url) extra.url = item.url;
      if (prefixEngine) {
        extra.engine = prefix.engine;
        if (!item.url && !item.hint) extra.hint = prefixEngine.name;
        extra.prefix = prefixEngine.badge || prefixEngine.name;
      }
      suggestions.push({ text, kind: item.kind, ...extra });
      return suggestions.length >= limit;
    };

    if (prefixEngine) {
      // The shortcut itself is the most likely intent ("g git" → GitHub),
      // followed by recent searches and curated phrases for the same prefix.
      for (const text of rankMatches(history, lower, needle, limit)) {
        if (add({ text, kind: "history", hint: "最近搜索" })) return suggestions;
      }
      for (const shortcut of matchShortcuts(shortcuts, needle)) {
        if (add({ text: shortcut.title, kind: "shortcut", hint: "打开", url: shortcut.url })) {
          return suggestions;
        }
      }
      for (const text of rankMatches(CURATED_QUERIES, lower, needle, limit + 2)) {
        if (lower(text) !== needle && add({ text, kind: "curated" })) return suggestions;
      }
      if (suggestions.length < 2) {
        for (const candidate of generatedCandidates(query)) {
          if (add(candidate)) return suggestions;
        }
      }
      return suggestions.slice(0, limit);
    }

    // Plain query (no prefix): history → shortcuts → curated → generated.
    for (const text of rankMatches(history, lower, needle, limit)) {
      if (add({ text, kind: "history", hint: "最近搜索" })) return suggestions;
    }

    for (const shortcut of matchShortcuts(shortcuts, needle)) {
      if (add({ text: shortcut.title, kind: "shortcut", hint: "打开", url: shortcut.url })) {
        return suggestions;
      }
    }

    const curatedMatches = rankMatches(
      CURATED_QUERIES,
      lower,
      needle,
      limit + 2
    ).filter((text) => lower(text) !== needle);
    for (const text of curatedMatches) {
      if (add({ text, kind: "curated" })) return suggestions;
    }

    if (suggestions.length < 2) {
      for (const candidate of generatedCandidates(query)) {
        if (add(candidate)) return suggestions;
      }
    }
    return suggestions.slice(0, limit);
  }

  return {
    MAX_HISTORY,
    CURATED_QUERIES,
    ENGINES,
    normalizeText,
    normalizeHistory,
    rememberQuery,
    removeQuery,
    clearHistory,
    generateSuggestions
  };
});
