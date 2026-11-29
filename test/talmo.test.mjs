import { resolveTheme, readThemePref, filterItems, clamp } from "../src/talmo.js";

let failed = 0;
function assert(cond, msg) {
  if (!cond) {
    failed++;
    console.error("FAIL:", msg);
  } else {
    console.log("ok  ", msg);
  }
}

assert(resolveTheme("dark", false) === "dark", "resolveTheme honors dark pref");
assert(resolveTheme("light", true) === "light", "resolveTheme honors light pref");
assert(resolveTheme("system", true) === "dark", "resolveTheme system + dark mq");
assert(resolveTheme("system", false) === "light", "resolveTheme system + light mq");
assert(resolveTheme("auto", true) === "dark", "unknown pref falls back to system");

const mem = {
  data: {},
  getItem(k) { return this.data[k] ?? null; },
  setItem(k, v) { this.data[k] = v; },
};
assert(readThemePref(mem) === "light", "missing pref defaults to light");
mem.setItem("talmo-ui:theme", JSON.stringify("dark"));
assert(readThemePref(mem) === "dark", "reads stored dark pref");
mem.setItem("talmo-ui:theme", "not-json");
assert(readThemePref(mem) === "light", "corrupt JSON falls back to light");
mem.setItem("talmo-ui:theme", JSON.stringify("neon"));
assert(readThemePref(mem) === "light", "invalid value falls back to light");

const items = [
  { label: "Studio", hint: "Home", group: "Pages" },
  { label: "Planner", group: "Pages" },
  { label: "Quay House retrofit", group: "Projects", hint: "Handover" },
];
assert(filterItems(items, "").length === 3, "empty query returns all");
assert(filterItems(items, "  quay ").map((i) => i.label).join() === "Quay House retrofit", "filters by label, trimmed, case-insensitive");
assert(filterItems(items, "handover").length === 1, "filters by hint");
assert(filterItems(items, "pages").length === 2, "filters by group");
assert(filterItems(items, "zzzz").length === 0, "no match is empty");

assert(clamp(5, 0, 10) === 5, "clamp mid");
assert(clamp(-2, 0, 10) === 0, "clamp min");
assert(clamp(99, 0, 10) === 10, "clamp max");
assert(clamp("3", 0, 10) === 3, "clamp coerces numbers");
assert(clamp("nope", 0, 10) === 0, "clamp non-numeric uses min");

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log("\nAll unit tests passed.");
