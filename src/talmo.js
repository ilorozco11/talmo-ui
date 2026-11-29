/**
 * talmo-ui — tiny vanilla component helpers.
 * Static chrome is CSS classes; this module wires accordion, tabs,
 * modal, drawer, toast, theme, mobile nav, finder, menus and toggles.
 */
const THEME_KEY = "talmo-ui:theme";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function resolveTheme(pref, systemDark = false) {
  if (pref === "dark" || pref === "light") return pref;
  return systemDark ? "dark" : "light";
}

export function readThemePref(store) {
  try {
    const raw = (store || localStorage).getItem(THEME_KEY);
    if (!raw) return "light";
    const v = JSON.parse(raw);
    return v === "dark" || v === "light" || v === "system" ? v : "light";
  } catch {
    return "light";
  }
}

export function filterItems(items, query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return items.slice();
  return items.filter((it) => {
    const hay = `${it.label || ""} ${it.hint || ""} ${it.group || ""}`.toLowerCase();
    return hay.includes(q);
  });
}

export function clamp(n, min, max) {
  n = Number(n);
  if (!Number.isFinite(n)) n = min;
  return Math.min(max, Math.max(min, n));
}

function systemDark() {
  return typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyTheme(pref, doc = document) {
  const t = resolveTheme(pref, systemDark());
  doc.documentElement.dataset.theme = t;
  const meta = doc.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", t === "dark" ? "#0d0d0d" : "#e5e5e2");
  $$("[data-tl='theme']", doc).forEach((btn) => {
    const next = t === "dark" ? "light" : "dark";
    btn.setAttribute("aria-pressed", String(t === "dark"));
    btn.setAttribute("aria-label", `Switch to ${next} mode`);
  });
  return t;
}

export const theme = {
  key: THEME_KEY,
  resolve: resolveTheme,
  read: readThemePref,
  apply: applyTheme,
  set(pref, store) {
    const s = store || (typeof localStorage !== "undefined" ? localStorage : null);
    if (s) s.setItem(THEME_KEY, JSON.stringify(pref));
    return applyTheme(pref);
  },
  toggle() {
    const now = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    return theme.set(now);
  },
  init() {
    return applyTheme(readThemePref());
  },
};

function focusables(el) {
  return $$('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea,[tabindex]:not([tabindex="-1"])', el)
    .filter((n) => !n.hasAttribute("hidden") && n.closest("[hidden]") == null);
}

function trapFocus(e, el) {
  if (e.key !== "Tab") return;
  const f = focusables(el);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    last.focus();
    e.preventDefault();
  } else if (!e.shiftKey && document.activeElement === last) {
    first.focus();
    e.preventDefault();
  }
}

function moveThumb(root, active, thumbSel) {
  const thumb = $(thumbSel, root);
  if (!thumb || !active) return;
  const r = root.getBoundingClientRect();
  const a = active.getBoundingClientRect();
  thumb.style.left = `${a.left - r.left}px`;
  thumb.style.width = `${a.width}px`;
}

/* ---------- tabs ---------- */
export function initTabs(root) {
  $$("[data-tl='tabs']", root).forEach((tablist) => {
    const tabs = $$('[role="tab"]', tablist);
    const sync = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute("aria-controls") || "");
        if (panel) panel.hidden = !on;
      });
      moveThumb(tablist, tab, ".tabs__line");
      if (focus) tab.focus();
    };
    tablist.addEventListener("click", (e) => {
      const tab = e.target.closest('[role="tab"]');
      if (tab && tablist.contains(tab)) sync(tab);
    });
    tablist.addEventListener("keydown", (e) => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      const next = e.key === "ArrowRight" || e.key === "ArrowDown";
      const prev = e.key === "ArrowLeft" || e.key === "ArrowUp";
      if (next || prev) {
        e.preventDefault();
        const t = tabs[(i + (next ? 1 : -1) + tabs.length) % tabs.length];
        sync(t, true);
      } else if (e.key === "Home") {
        e.preventDefault();
        sync(tabs[0], true);
      } else if (e.key === "End") {
        e.preventDefault();
        sync(tabs[tabs.length - 1], true);
      }
    });
    sync(tabs.find((t) => t.getAttribute("aria-selected") === "true") || tabs[0]);
  });
}

/* ---------- accordion ---------- */
export function initAccordion(root) {
  $$("[data-tl='accordion']", root).forEach((acc) => {
    const multi = acc.hasAttribute("data-tl-multi");
    acc.addEventListener("click", (e) => {
      const btn = e.target.closest(".fold__head, [data-tl-fold]");
      if (!btn || !acc.contains(btn)) return;
      const fold = btn.closest(".fold") || btn.parentElement;
      const open = fold.classList.contains("is-open");
      if (!multi) $$(".fold.is-open", acc).forEach((f) => {
        f.classList.remove("is-open");
        const b = $(".fold__head", f);
        if (b) b.setAttribute("aria-expanded", "false");
      });
      fold.classList.toggle("is-open", !open);
      btn.setAttribute("aria-expanded", String(!open));
    });
  });
}

/* ---------- segmented + chips ---------- */
function bindPressedGroup(root, sel, itemSel, thumbSel) {
  $$(sel, root).forEach((box) => {
    const items = $$(itemSel, box);
    const sync = (btn) => {
      items.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      if (thumbSel) moveThumb(box, btn, thumbSel);
    };
    box.addEventListener("click", (e) => {
      const btn = e.target.closest(itemSel);
      if (btn && box.contains(btn)) sync(btn);
    });
    box.addEventListener("keydown", (e) => {
      const i = items.indexOf(document.activeElement);
      if (i < 0 || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
      e.preventDefault();
      const t = items[(i + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length];
      t.focus();
      sync(t);
    });
    sync(items.find((b) => b.getAttribute("aria-pressed") === "true") || items[0]);
  });
}

export function initSeg(root) {
  bindPressedGroup(root, "[data-tl='seg']", "button", ".seg__thumb");
}
export function initChips(root) {
  $$("[data-tl='chips']", root).forEach((box) => {
    const multi = box.hasAttribute("data-tl-multi");
    box.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn || !box.contains(btn)) return;
      const on = btn.getAttribute("aria-pressed") === "true";
      if (!multi) $$(".chip", box).forEach((c) => c.setAttribute("aria-pressed", "false"));
      btn.setAttribute("aria-pressed", String(multi ? !on : true));
    });
  });
}

/* ---------- switch / checkbox ---------- */
export function initToggles(root) {
  root.addEventListener("click", (e) => {
    const sw = e.target.closest("[data-tl='switch'], [data-tl='check']");
    if (!sw || !root.contains(sw)) return;
    const on = sw.getAttribute("aria-checked") !== "true";
    sw.setAttribute("aria-checked", String(on));
    sw.dispatchEvent(new CustomEvent("tl:change", { bubbles: true, detail: { checked: on } }));
  });
  root.addEventListener("keydown", (e) => {
    const sw = e.target.closest("[data-tl='switch'], [data-tl='check']");
    if (!sw || (e.key !== " " && e.key !== "Enter")) return;
    e.preventDefault();
    sw.click();
  });
}

/* ---------- stepper ---------- */
export function initStepper(root) {
  $$("[data-tl='stepper']", root).forEach((el) => {
    const min = Number(el.dataset.min || 0);
    const max = Number(el.dataset.max || 99);
    const out = $("output", el);
    const set = (n) => {
      n = clamp(n, min, max);
      el.dataset.value = String(n);
      if (out) out.value = n;
      el.dispatchEvent(new CustomEvent("tl:change", { bubbles: true, detail: { value: n } }));
    };
    el.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const cur = Number(el.dataset.value || out?.value || 0);
      set(cur + (btn.classList.contains("is-add") || btn.dataset.dir === "up" ? 1 : -1));
    });
  });
}

/* ---------- overlays: modal / drawer ---------- */
const stack = [];

function layer(kind, node) {
  return { kind, node, last: document.activeElement };
}

function closeTop() {
  const top = stack.pop();
  if (!top) return;
  hideLayer(top);
}

function hideLayer(top) {
  const wrap = top.node.closest(".modal-wrap") || top.node;
  const scrim = top.scrim;
  wrap.hidden = true;
  if (scrim) scrim.hidden = true;
  top.node.dispatchEvent(new CustomEvent("tl:close", { bubbles: true }));
  if (top.last && typeof top.last.focus === "function") top.last.focus();
}

function openLayer(kind, idOrEl) {
  const node = typeof idOrEl === "string" ? document.getElementById(idOrEl.replace(/^#/, "")) : idOrEl;
  if (!node) return null;
  const wrap = node.closest(".modal-wrap") || node;
  wrap.hidden = false;
  node.hidden = false;
  let scrim = node.previousElementSibling?.classList.contains("scrim")
    ? node.previousElementSibling
    : wrap.querySelector(".scrim") || document.querySelector(`[data-tl-scrim='${node.id}']`);
  if (scrim) scrim.hidden = false;
  if (node.getAttribute("data-tl") === "finder") {
    finderState.open = true;
    const input = $("input", node);
    if (input) { input.value = ""; input.focus(); }
  }
  const rec = layer(kind, node);
  rec.scrim = scrim;
  stack.push(rec);
  const f = focusables(node)[0] || node;
  if (!node.hasAttribute("tabindex")) node.tabIndex = -1;
  f.focus();
  node.dispatchEvent(new CustomEvent("tl:open", { bubbles: true }));
  return rec;
}

export const modal = {
  open: (el) => openLayer("modal", el),
  close: closeTop,
};

export const drawer = {
  open: (el) => openLayer("drawer", el),
  close: closeTop,
};

export function initOverlays(root) {
  root.addEventListener("click", (e) => {
    const open = e.target.closest("[data-tl-open]");
    if (open) {
      const id = open.getAttribute("data-tl-open");
      const kind = open.getAttribute("data-tl-kind") || (id && id.includes("drawer") ? "drawer" : "modal");
      openLayer(kind, id);
      return;
    }
    if (e.target.classList.contains("scrim") || e.target.closest("[data-tl-close]")) {
      closeTop();
    }
  });
}

function onGlobalKey(e) {
  if (e.key === "Escape") {
    if (finderState.open) return closeFinder();
    if (openMenu) return closeMenu();
    if (stack.length) {
      e.preventDefault();
      closeTop();
    }
  }
  if (stack.length && e.key === "Tab") {
    const top = stack[stack.length - 1];
    trapFocus(e, top.node);
  }
  const meta = e.metaKey || e.ctrlKey;
  if (meta && e.key.toLowerCase() === "k") {
    const box = $("[data-tl='finder']");
    if (box) {
      e.preventDefault();
      openFinder();
    }
  }
}

/* ---------- toast ---------- */
let toastHost;
function host() {
  if (toastHost && toastHost.isConnected) return toastHost;
  toastHost = document.createElement("div");
  toastHost.className = "toasts";
  toastHost.setAttribute("aria-live", "polite");
  toastHost.setAttribute("aria-relevant", "additions");
  document.body.appendChild(toastHost);
  return toastHost;
}

export const toast = {
  show(opts) {
    const o = typeof opts === "string" ? { message: opts } : opts || {};
    const el = document.createElement("div");
    el.className = "toast" + (o.tone === "warn" ? " is-warn" : "");
    el.setAttribute("role", "status");
    el.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg><span></span>`;
    el.querySelector("span").textContent = o.message || o.title || "";
    if (o.action) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = o.action;
      b.addEventListener("click", () => {
        o.onAction && o.onAction();
        el.remove();
      });
      el.appendChild(b);
    }
    host().appendChild(el);
    const ms = o.timeout == null ? 4200 : o.timeout;
    if (ms > 0) setTimeout(() => el.remove(), ms);
    return el;
  },
};

/* ---------- menus ---------- */
let openMenu = null;
function closeMenu() {
  if (!openMenu) return;
  openMenu.pop.hidden = true;
  openMenu.btn.setAttribute("aria-expanded", "false");
  openMenu = null;
}
export function initMenus(root) {
  root.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tl='menu']");
    if (btn) {
      const id = btn.getAttribute("aria-controls") || btn.dataset.tlTarget;
      const pop = document.getElementById(id);
      if (!pop) return;
      const willOpen = openMenu?.btn !== btn;
      closeMenu();
      if (!willOpen) return;
      const r = btn.getBoundingClientRect();
      pop.hidden = false;
      pop.style.top = `${r.bottom + 8}px`;
      pop.style.left = `${Math.min(r.right - pop.offsetWidth, r.left)}px`;
      if (parseFloat(pop.style.left) < 8) pop.style.left = "8px";
      btn.setAttribute("aria-expanded", "true");
      openMenu = { btn, pop };
      e.stopPropagation();
      return;
    }
    if (openMenu && !openMenu.pop.contains(e.target)) closeMenu();
  });
}

/* ---------- finder ---------- */
const finderState = { open: false, index: 0, items: [] };

export function closeFinder() {
  const box = $("[data-tl='finder']");
  const scrim = $("[data-tl-scrim='finder']");
  if (box) box.hidden = true;
  if (scrim) scrim.hidden = true;
  finderState.open = false;
  if (stack.length && stack[stack.length - 1].node === box) stack.pop();
}

export function openFinder() {
  const box = $("[data-tl='finder']");
  const scrim = $("[data-tl-scrim='finder']");
  if (!box) return;
  if (scrim) scrim.hidden = false;
  box.hidden = false;
  finderState.open = true;
  const input = $("input", box);
  renderFinder($$("[data-tl-item]", box).map(elFromItem));
  if (input) {
    input.value = "";
    input.focus();
  }
}

function elFromItem(el) {
  return { el, label: el.dataset.label || el.textContent, hint: el.dataset.hint || "", group: el.dataset.group || "" };
}

function renderFinder(items) {
  finderState.items = items;
  finderState.index = 0;
  paintFinder();
}

function paintFinder() {
  const box = $("[data-tl='finder']");
  if (!box) return;
  const q = ($("input", box)?.value || "").trim();
  const visible = [];
  $$("[data-tl-item]", box).forEach((el) => {
    const it = elFromItem(el);
    const on = filterItems([it], q).length > 0;
    el.hidden = !on;
    if (on) visible.push(el);
  });
  $$("[data-tl-group]", box).forEach((g) => {
    const nextItems = [];
    let n = g.nextElementSibling;
    while (n && !n.hasAttribute("data-tl-group")) {
      if (n.hasAttribute("data-tl-item")) nextItems.push(n);
      n = n.nextElementSibling;
    }
    g.hidden = nextItems.every((i) => i.hidden);
  });
  finderState.items = visible;
  if (finderState.index >= visible.length) finderState.index = 0;
  visible.forEach((el, i) => el.setAttribute("aria-selected", String(i === finderState.index)));
}

export function initFinder(root) {
  const box = $("[data-tl='finder']", root) || $("[data-tl='finder']");
  if (!box) return;
  const input = $("input", box);
  if (input) input.addEventListener("input", paintFinder);
  box.addEventListener("keydown", (e) => {
    const n = finderState.items.length;
    if (!n) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      finderState.index = (finderState.index + 1) % n;
      paintFinder();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      finderState.index = (finderState.index - 1 + n) % n;
      paintFinder();
    } else if (e.key === "Enter") {
      e.preventDefault();
      const el = finderState.items[finderState.index];
      if (el) {
        el.click();
        closeFinder();
      }
    }
  });
  box.addEventListener("click", (e) => {
    const item = e.target.closest("[data-tl-item]");
    if (item) closeFinder();
  });
}

/* ---------- nav thumbs + mobile more ---------- */
export function initNav(root) {
  $$("[data-tl='tnav'], [data-tl='tabbar']", root).forEach((nav) => {
    const thumb = $("[data-tl-pill], .tnav__pill, .tabbar__pill", nav);
    const current = $("[aria-current='page']", nav);
    const sel = nav.matches("[data-tl='tabbar']") ? ".tabbar__pill" : ".tnav__pill";
    if (thumb) moveThumb(nav, current, sel.startsWith(".") ? sel : ".tnav__pill");
    window.addEventListener("resize", () => moveThumb(nav, $("[aria-current='page']", nav), nav.classList.contains("tabbar") ? ".tabbar__pill" : ".tnav__pill"));
  });
}

/* ---------- boot ---------- */
export function init(root = document) {
  theme.init();
  initTabs(root);
  initAccordion(root);
  initSeg(root);
  initChips(root);
  initToggles(root);
  initStepper(root);
  initOverlays(root);
  initMenus(root);
  initFinder(root);
  initNav(root);
  document.addEventListener("keydown", onGlobalKey);
  $$("[data-tl='theme']", root).forEach((btn) => {
    btn.addEventListener("click", () => theme.toggle());
  });
  window.addEventListener("resize", () => {
    $$("[data-tl='tabs']", root).forEach((tl) => moveThumb(tl, $('[aria-selected="true"]', tl), ".tabs__line"));
    $$("[data-tl='seg']", root).forEach((s) => moveThumb(s, $('[aria-pressed="true"]', s), ".seg__thumb"));
  });
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => init());
  else init();
}
