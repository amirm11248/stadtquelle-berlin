import { chromium, webkit } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
const outDir = process.argv[2] || "dist";
assert(statSync(outDir + "/drop.svg").size);
const server = await preview({
  build: { outDir },
  preview: { host: "127.0.0.1", port: 0, open: false },
});
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
try {
  for (const base of [
    "/",
    "/stadtquelle-berlin/",
    ...(process.env.LIVE
      ? ["https://amirm11248.github.io/stadtquelle-berlin/"]
      : []),
  ]) {
    for (const width of [1440, 390]) {
      const local = server.resolvedUrls.local[0],
        root = new URL(base, local).href;
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        locale: "de-DE",
        reducedMotion: "reduce",
        colorScheme: width === 390 ? "dark" : "light",
      });
      page.setDefaultTimeout(12000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.status() >= 400) errors.push([r.status(), r.url()]);
      });
      page.on("request", (r) => {
        if (/^https?:/.test(r.url()) && !r.url().startsWith(root))
          errors.push(r.url());
      });
      if (base === "/stadtquelle-berlin/")
        await page.route(root + "**", async (r) =>
          r.fulfill({
            response: await r.fetch({
              url: local + r.request().url().slice(root.length),
            }),
          }),
        );
      const start = Date.now();
      await page.goto(root);
      const ready = async () => {
        await page.evaluate(async () =>
          Promise.all(
            [...document.images].map(async (i) => {
              await i.decode();
              if (!i.naturalWidth) throw Error(i.src);
            }),
          ),
        );
      };
      await page.locator(".brand").waitFor();
      await ready();
      const perf = await page.evaluate(() => {
        let a = performance.getEntriesByType("resource");
        return [a.length, a.reduce((s, r) => s + r.decodedBodySize, 0)];
      });
      if (base === "/" && outDir !== "dist")
        await page.screenshot({
          path: "reports/baseline/home-" + width + ".png",
        });
      await page.locator("header nav button").nth(1).click();
      await page.locator(".metrics").waitFor();
      const mapMs = Date.now() - start;
      const now = Date.now();
      await page.getByRole("button", { name: "Hitze", exact: true }).click();
      await page
        .getByRole("button", { name: "Hitze", exact: true, pressed: true })
        .waitFor();
      console.log(base, width, ...perf, mapMs, Date.now() - now);
      for (const i of [2, 3, 0, 1]) {
        await page.locator("header nav button").nth(i).click();
        await ready();
        if (i === 3) await page.keyboard.press("Escape");
      }
      assert.deepEqual(errors, []);
      await page.unrouteAll({ behavior: "wait" });
      await page.close();
    }
  }
  let other;
  try {
    other = await webkit.launch();
  } catch (e) {
    console.log("WebKit BLOCKED", e.message.split("\n")[0]);
  }
  if (other) {
    const p = await other.newPage();
    await p.goto(server.resolvedUrls.local[0]);
    await p.locator(".brand").waitFor();
    await p.locator("header nav button").nth(1).click();await p.locator(".metrics").waitFor();console.log("WebKit",other.version(),"home and map")
    await other.close();
  }
} finally {
  await browser.close();
  await server.close();
}
