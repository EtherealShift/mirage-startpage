"use strict";

// Optional end-to-end checks. Each run gets a disposable Chrome profile.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path");
const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const historyKey = "mirage.searchHistory.v1";

async function run() {
  const context = await chromium.launchPersistentContext("", {
    headless: true,
    channel: "chrome",
    args: ["--enable-unsafe-extension-debugging", "--disable-sync", "--disable-background-networking"],
    ignoreDefaultArgs: ["--disable-extensions"]
  });
  try {
    const session = await context.browser().newBrowserCDPSession();
    const { id } = await session.send("Extensions.loadUnpacked", { path: root });
    const url = "chrome-extension://" + id + "/newtab.html";
    const errors = [];
    context.on("weberror", (e) => errors.push(e.error().message));
    context.setDefaultTimeout(8000);
    const page = await context.newPage();
    await page.goto(url);
    await page.locator("#shortcuts a").first().waitFor();
    const tile = key => page.locator('.scene-tile:has(input[value="' + key + '"])');
    const choose = key => tile(key).locator(".scene-name").click();
    const open = () => page.locator("#open-settings").click();
    const view = name => page.locator('[data-view="' + name + '"]').click();
    const close = () => page.locator("#close-settings").click();
    const readHistory = () => page.evaluate(async key => (await chrome.storage.local.get(key))[key], historyKey);
    const composition = await page.evaluate(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect();
      const search = rect("#search-form");
      const dock = rect(".shortcuts-wrap");
      const clock = rect("#clock");
      return {
        centred: [clock,search,dock].every(r => Math.abs(r.left + r.width / 2 - innerWidth / 2) < 1),
        gap: dock.top - search.bottom,
        width: search.width,
        footerGap: innerHeight - rect("#quote-block").bottom,
        space: (innerHeight - dock.bottom) / innerHeight
      };
    });
    assert.ok(composition.centred && composition.gap > 0 && composition.gap <= 24 && composition.space > .25);
    assert.ok(composition.width > 700 && composition.footerGap > 0 && composition.footerGap < 70);
    assert.ok(await page.locator("#quote-block").isVisible());
    const quote = page.locator("#quote-text");
    assert.equal(await page.locator("#quote-refresh, #quote-block svg").count(), 0);
    assert.equal(await page.locator("#quote-block button").count(), 1);
    for (const key of ["click", "Enter", "Space"]) {
      const line = await quote.textContent();
      if (key === "click") await quote.click();
      else await quote.press(key);
      await page.waitForFunction(old => document.querySelector("#quote-text").textContent !== old, line);
      assert.equal(await quote.evaluate(el => el === document.activeElement), true);
      assert.ok(await page.locator("#quote-source").textContent());
    }
    await open();
    await view("appearance");
    await page.locator("#toggle-quote").click();
    assert.ok(await page.locator("#quote-block").isHidden());
    await page.locator("#toggle-quote").click();
    assert.ok(await page.locator("#quote-block").isVisible());
    await view("wallpapers");
    // Only the panel body scrolls. Keep the heading and close control pinned.
    assert.ok(await page.locator("#settings-dialog").evaluate(el => el.scrollHeight === el.clientHeight));
    const filter = name => page.locator('[data-filter="' + name + '"]').click();
    const visibleTiles = page.locator("#scene-options .scene-tile:visible");
    assert.deepEqual(await page.locator("#scene-filters button").evaluateAll(els => els.map(e => e.dataset.filter)), ["all", "favorites"]);
    assert.equal(await page.locator(".scene-dynamic").count(), 8);
    for (const [name, count] of Object.entries({favorites: 3, all: 9})) {
      await filter(name);
      assert.equal(await visibleTiles.count(), count);
      assert.equal(await page.locator("#scene-empty").isVisible(), count === 0);
    }
    assert.equal(await page.locator(".scene-video-preview[src]").count(), 0);
    await tile("anime-girl2").hover();
    await tile("anime-girl2").locator("video.is-ready").waitFor();
    await tile("anime-girl2").locator('canvas[data-anime-state=playing][data-video-active=true]').waitFor();
    assert.equal(await page.locator(".scene-video-preview[src]").count(), 1);
    await tile("lantern").hover();
    await tile("lantern").locator("canvas[data-anime-state=playing]").waitFor();
    assert.equal(await page.locator(".scene-video-preview[src]").count(), 0);
    for (const key of ["magnolia-court", "anime-girl2", "breeze", "lantern", "drizzle", "platform", "torii", "starlight"]) {
      const effect = {"magnolia-court":"magnolia", "anime-girl2":"butterfly-night"}[key] || key;
      await choose(key);
      await page.locator('#anime-canvas[data-anime-effect="' + effect + '"][data-anime-state=playing]').waitFor();
      await page.locator("#scene-previous").waitFor({state: "hidden"});
      if (["platform","torii","starlight"].includes(key)) {
        const dimensions = await page.evaluate(async key => {
          const image = new Image();
          image.src = MirageCore.SCENES[key].image;
          await image.decode();
          return [image.naturalWidth, image.naturalHeight];
        },key);
        assert.deepEqual(dimensions,[3840,2160],key);
      }
      const changed = await page.locator("#anime-canvas").evaluate(async canvas => {
        const frame = canvas.toDataURL();
        await new Promise(resolve => setTimeout(resolve, 250));
        return frame !== canvas.toDataURL();
      });
      assert.ok(changed, key + " must animate");
    }
    await choose("winter");
    await filter("favorites");
    for (const key of ["winter","magnolia-court","anime-girl2"]) {
      await tile(key).locator(".scene-fav").click();
    }
    assert.ok(await page.locator("#scene-empty").isVisible());
    await filter("all");
    assert.equal(await page.locator("#engine-options input:checked").inputValue(), "bing");
    await tile("magnolia-court").locator(".scene-fav").click();
    await filter("favorites");
    assert.equal(await visibleTiles.count(), 1);
    await filter("all");
    assert.equal(await tile("magnolia-court").locator(".scene-fav").getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator("#scene-options input:checked").inputValue(), "winter");
    await page.locator("#toggle-favorites-only").click();
    assert.ok(await page.locator("#toggle-rotate-favorites").isChecked());
    await close();
    await page.waitForFunction(() => [...document.querySelectorAll(".scene-video-preview")].every(v => v.paused));
    await page.locator("#scene-switch").click();
    await page.locator('html[data-scene="magnolia-court"]').waitFor();
    await open();
    assert.equal(await page.locator("#scene-options input:checked").inputValue(), "magnolia-court");
    assert.equal(await page.locator(".scene-video-preview").count(), 1);
    await page.locator("#toggle-favorites-only").click();
    console.log("OK – settings, favourites, rotation and reopening");

    await choose("magnolia-court");
    await close();
    await page.locator("#scene-previous").waitFor({state: "hidden"});
    // The old transition re-ran the staggered entrance 860ms after the click.
    // Observe the entire interval, including delayed restarts.
    const metrics = await page.evaluate(async () => {
      const selectors = [".clock-block", ".search-shell", ".shortcuts-wrap", ".shortcut-slot", ".brand", ".quote-block", ".quote-text"];
      const items = selectors.map(selector => document.querySelector(selector));
      const initial = items.map(item => item.getBoundingClientRect());
      const result = { minOpacity: 1, maxShift: 0, frames: 0, sawTransition: false };
      const start = performance.now();
      document.querySelector("#scene-switch").click();
      do {
        await new Promise(requestAnimationFrame);
        result.frames++;
        if (!document.querySelector("#scene-previous").hidden) result.sawTransition = true;
        items.forEach((item, i) => {
          if (!item.isConnected) throw new Error("Foreground remounted during scene switch");
          const rect = item.getBoundingClientRect();
          let opacity = 1;
          for (let node = item; node; node = node.parentElement) {
            const style = getComputedStyle(node);
            opacity *= style.visibility === "visible" ? Number(style.opacity) : 0;
          }
          result.minOpacity = Math.min(result.minOpacity, opacity);
          result.maxShift = Math.max(result.maxShift, Math.abs(rect.top - initial[i].top), Math.abs(rect.left - initial[i].left));
        });
      } while (performance.now() - start < 2300);
      return result;
    });
    console.log("Video switch", metrics);
    assert.ok(metrics.frames > 5 && metrics.sawTransition);
    assert.equal(metrics.minOpacity, 1);
    assert.ok(metrics.maxShift < 0.5);
    await page.locator('html[data-scene="anime-girl2"] #wallpaper-video.is-active').waitFor();
    await page.locator("#scene-previous").waitFor({state: "hidden"});
    await open();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(() => [...document.querySelectorAll("video")].every(v => v.paused));
    await choose("breeze");
    assert.ok(await page.locator("#scene-previous").isHidden());
    await choose("anime-girl2");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.locator("#wallpaper-video.is-active").waitFor();
    await page.locator("#anime-canvas[data-video-active=true][data-anime-state=playing]").waitFor();
    await page.locator("#wallpaper-video").dispatchEvent("error");
    await page.locator('html[data-video-scene="off"] #anime-canvas[data-anime-state="playing"]:not([data-video-active])').waitFor();
    await page.evaluate(() => {
      for (const key of ["magnolia-court", "breeze", "drizzle", "winter", "anime-girl2"]) {
        document.querySelector('.scene-tile[data-key="' + key + '"] input').click();
      }
    });
    await page.locator('html[data-scene="anime-girl2"] #wallpaper-video[src$="anime-girl2.mp4"]').waitFor();
    await page.locator("#wallpaper-video.is-active").waitFor();
    await page.locator("#scene-previous").waitFor({state: "hidden"});
    const second = await context.newPage();
    await second.goto(url);
    await second.locator("#shortcuts a").first().waitFor();
    await page.bringToFront();
    await page.locator("#custom-video-input").setInputFiles(path.join(root, "assets/wallpapers/anime-girl2.mp4"));
    await page.locator("#wallpaper-video.is-active.is-custom").waitFor();
    await second.locator("body.has-custom-video").waitFor();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(() => {
      const player = document.querySelector("#wallpaper-video");
      return player.paused && player.readyState >= 2 && getComputedStyle(player).opacity === "1";
    });
    await page.reload();
    await page.locator("#wallpaper-video.is-active.is-custom").waitFor();
    assert.ok(await page.locator("#wallpaper-video").evaluate(el => el.paused));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.waitForFunction(() => !document.querySelector("#wallpaper-video").paused);
    await page.reload();
    await page.locator("#wallpaper-video.is-active.is-custom").waitFor();
    await page.locator("#scene-switch").click();
    await page.locator('html[data-scene="winter"] #wallpaper-video:not([src])').waitFor({ state: "attached" });
    await second.locator('html[data-scene="winter"] body:not(.has-custom-video)').waitFor();
    console.log("OK – video, reduced motion, Canvas fallback and custom video persistence");

    await page.evaluate(key => chrome.storage.local.set({ [key]: ["Mirage alpha", "Mirage beta", "天气"] }), historyKey);
    await second.waitForFunction(() => document.querySelectorAll(".history-item").length === 3);
    await page.locator("#query").fill("Mirage");
    await page.locator(".search-suggestion-delete").first().click();
    await page.waitForFunction(() => document.querySelectorAll(".history-item").length === 2);
    await second.waitForFunction(() => document.querySelectorAll(".history-item").length === 2);
    assert.deepEqual(await readHistory(), ["Mirage beta", "天气"]);
    await open();
    await view("search");
    await page.locator(".history-item-delete").first().click();
    await second.waitForFunction(() => document.querySelectorAll(".history-item").length === 1);
    assert.deepEqual(await readHistory(), ["天气"]);
    await page.locator("#clear-search-history").click();
    await second.waitForFunction(() => document.querySelectorAll(".history-item").length === 0);
    assert.deepEqual(await readHistory(), []);
    await page.reload();
    await open();
    await view("search");
    assert.ok(await page.locator("#history-block").isHidden());
    await view("appearance");
    await page.locator("#toggle-notes").click();
    await close();
    await page.locator("#notes-input").fill("跨标签页测试");
    await page.locator("#notes-input").press("Enter");
    await second.locator(".note-text").waitFor();
    assert.equal(await second.locator(".note-text").textContent(), "跨标签页测试");
    assert.ok(await page.locator(".note-toggle").evaluate(button => {
      button.focus();
      document.querySelector("#scene-switch").click();
      return button.isConnected && document.activeElement === button;
    }));
    await open();
    await page.setViewportSize({ width: 390, height: 844 });
    for (const tab of ["search","general","appearance","wallpapers"]) {
      await view(tab);
      assert.ok(await page.locator(".sheet-body").evaluate(el => el.scrollWidth <= el.clientWidth));
      assert.equal(await page.locator('[data-section="' + tab + '"]:visible').count() > 0, true);
    }
    await close();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    console.log("OK – history deletion, clear, cross-tab updates and narrow layout");
  } finally {
    await context.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
