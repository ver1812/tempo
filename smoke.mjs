import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4173, strictPort: true },
});
let browser;
try {
  browser = await chromium.launch(process.env.CI ? {} : { channel: "chrome" });
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto("http://127.0.0.1:4173");
  await p.locator(".face").waitFor();
  await p.evaluate(() =>
    navigator.serviceWorker.ready
      .then(() => document.fonts.ready)
      .then(() => true),
  );
  await p.screenshot({ path: "/tmp/tempo-home.png" });
  await click("Timer");
  await click("05:00");
  await p.getByLabel("Minutes", { exact: true }).fill("0");
  await p.getByLabel("Seconds", { exact: true }).fill("2");
  await click("Set");
  await click("Start");
  await click("Clock");
  await p.reload();
  await p.getByRole("dialog").waitFor();
  await p.keyboard.press("Escape");
  assert(await p.getByRole("dialog").isVisible());
  await p.reload();
  await click("Dismiss");
  await click("Focus");
  await click("Start");
  await click("Pause");
  await click("Reset");
  await click("Skip");
  await p.getByText("Short break", { exact: true }).waitFor();
  await click("Settings");
  await click("Deep work");
  await click("Close");
  await click("Stopwatch");
  await click("Start");
  await click("Lap");
  await click("Pause");
  await p.getByText("Export CSV").waitFor();
  await p.setViewportSize({ width: 375, height: 812 });
  await click("World clock");
  await p.getByLabel("Find a city").fill("Paris");
  await p.getByText("+ Paris", { exact: false }).first().click();
  await p.screenshot({ path: "/tmp/tempo-world.png" });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await click("Clock");
  await p.context().setOffline(true);
  await p.reload();
  await p.locator(".face").waitFor();
  await p.screenshot({ path: "/tmp/tempo-mobile.png" });
  assert.deepEqual(errors, []);
  console.log(
    "Passed timer recovery, alarm, focus, laps, city search, mobile and offline reload",
  );
} finally {
  await browser?.close();
  server.httpServer.close();
}
