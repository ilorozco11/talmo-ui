import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const root = fileURLToPath(new URL("..", import.meta.url));
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
};

const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
  if (p === "/") p = "/demo/index.html";
  const file = normalize(join(root, p));
  if (!file.startsWith(root)) {
    res.writeHead(403); res.end(); return;
  }
  try {
    const st = await stat(file);
    if (!st.isFile()) throw new Error("not file");
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404); res.end("not found");
  }
});

await new Promise((r) => server.listen(0, "127.0.0.1", r));
const { port } = server.address();
const url = `http://127.0.0.1:${port}/demo/index.html`;

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  headless: "new",
  args: ["--no-sandbox", "--disable-gpu"],
});

let failed = 0;
function assert(cond, msg) {
  if (!cond) {
    failed++;
    console.error("FAIL:", msg);
  } else {
    console.log("ok  ", msg);
  }
}

const page = await browser.newPage();
page.setDefaultTimeout(15000);
await page.goto(url, { waitUntil: "networkidle0" });

const title = await page.title();
assert(/Talmo UI/.test(title), "page title loads");
assert(await page.$(".tnav"), "top pill nav is present");
assert(await page.$(".kpi--ink"), "ink KPI is present");
assert(await page.$(".tl"), "day planner is present");

// theme
const before = await page.evaluate(() => document.documentElement.dataset.theme);
await page.click("[data-tl='theme']");
const after = await page.evaluate(() => document.documentElement.dataset.theme);
assert(before !== after, `theme toggles (${before} → ${after})`);

// accordion
const accWasOpen = await page.$eval(".fold:nth-of-type(2)", (el) => el.classList.contains("is-open"));
await page.click(".fold:nth-of-type(2) .fold__head");
const accIsOpen = await page.$eval(".fold:nth-of-type(2)", (el) => el.classList.contains("is-open"));
const firstClosed = await page.$eval(".fold:nth-of-type(1)", (el) => el.classList.contains("is-open"));
assert(!accWasOpen && accIsOpen, "accordion opens the second fold");
assert(!firstClosed, "single accordion closes the previous fold");

// tabs
await page.click("#tab-agenda");
const agendaShown = await page.$eval("#panel-agenda", (el) => !el.hidden);
const weekHidden = await page.$eval("#panel-week", (el) => el.hidden);
const selected = await page.$eval("#tab-agenda", (el) => el.getAttribute("aria-selected"));
assert(agendaShown && weekHidden && selected === "true", "tabs switch panel and aria-selected");

// modal
await page.click("[data-tl-open='book-modal']");
const modalOpen = await page.$eval("#book-modal", (el) => {
  const wrap = el.closest(".modal-wrap");
  return wrap && !wrap.hidden;
});
assert(modalOpen, "modal opens");
await page.keyboard.press("Escape");
const modalClosed = await page.$eval("#book-modal", (el) => el.closest(".modal-wrap").hidden);
assert(modalClosed, "Escape closes modal");

// toast
await page.click("#btn-toast");
await page.waitForSelector(".toast");
const toastText = await page.$eval(".toast", (el) => el.textContent);
assert(/Session moved/.test(toastText), "toast appears with message");

// finder via keyboard
await page.keyboard.down("Control");
await page.keyboard.press("KeyK");
await page.keyboard.up("Control");
const finderOpen = await page.$eval("#finder", (el) => !el.hidden);
assert(finderOpen, "Ctrl/Cmd+K opens finder");
await page.keyboard.type("quay");
const visible = await page.$$eval("[data-tl-item]", (els) => els.filter((e) => !e.hidden).map((e) => e.textContent.trim()));
assert(visible.some((t) => /Quay House/.test(t)) && visible.length === 1, `finder filters to Quay House (got ${JSON.stringify(visible)})`);
await page.keyboard.press("Escape");
const finderClosed = await page.$eval("#finder", (el) => el.hidden);
assert(finderClosed, "Escape closes finder");

await browser.close();
server.close();

if (failed) {
  console.error(`\n${failed} smoke checks failed`);
  process.exit(1);
}
console.log("\nAll smoke checks passed.");
