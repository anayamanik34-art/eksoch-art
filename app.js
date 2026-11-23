// Eksoch Art Gallery: loads data.json (made by build_app.py) and renders the grid.
const ALL = "All";
const state = { tab: ALL, freeOnly: false, query: "" };
let data;

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};

function buyLink(col) {
  return col.buy_url
    ? { label: "Get the full pack on Etsy", url: col.buy_url }
    : { label: "See it in the Etsy shop", url: data.shop_url };
}

function visibleItems() {
  const q = state.query.trim().toLowerCase();
  const cols = state.tab === ALL ? data.collections : data.collections.filter((c) => c.name === state.tab);
  return cols.flatMap((col) => col.items.map((item) => ({ item, col })))
    .filter(({ item }) => !state.freeOnly || item.free)
    .filter(({ item, col }) => !q || item.title.toLowerCase().includes(q) || col.name.toLowerCase().includes(q));
}

function renderTabs() {
  const tabs = $("tabs");
  tabs.replaceChildren();
  const total = data.collections.reduce((n, c) => n + c.items.length, 0);
  for (const [name, n] of [[ALL, total], ...data.collections.map((c) => [c.name, c.items.length])]) {
    const b = el("button", { className: "tab", type: "button" }, name, el("span", { className: "n", textContent: n }));
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(state.tab === name));
    b.onclick = () => { state.tab = name; render(); };
    tabs.append(b);
  }
}

function renderBanner() {
  const banner = $("pack-banner");
  const col = data.collections.find((c) => c.name === state.tab);
  if (!col) { banner.hidden = true; return; }
  const free = col.items.filter((i) => i.free).length;
  const buy = buyLink(col);
  banner.replaceChildren(
    el("div", {},
      el("p", { textContent: col.description }),
      el("p", { className: "muted", textContent: `${free} free to download · ${col.items.length - free} more in the full pack` })),
    el("a", { className: "btn primary", href: buy.url, target: "_blank", rel: "noopener", textContent: buy.label }),
  );
  banner.hidden = false;
}

function renderGrid() {
  const items = visibleItems();
  const grid = $("grid");
  grid.replaceChildren(...items.map(({ item, col }) => {
    const card = el("button", { className: "card", type: "button" },
      el("div", { className: "ph" }, el("img", { src: item.thumb, alt: item.title, loading: "lazy", decoding: "async" })),
      el("p", { className: "t", textContent: item.title }),
      el("p", { className: "c", textContent: col.name }),
      el("span", { className: `badge ${item.free ? "free" : "lock"}`, textContent: item.free ? "FREE" : "In Etsy pack" }),
    );
    card.onclick = () => openViewer(item, col);
    return card;
  }));
  $("empty").hidden = items.length > 0;
}

function openViewer(item, col) {
  $("v-img").src = item.preview;
  $("v-img").alt = item.title;
  $("v-title").textContent = item.title;
  const buy = buyLink(col);
  const actions = [];
  if (item.free) {
    $("v-note").textContent = `Free download · ${item.free.label} · for personal use. The rest of the ${col.name} collection is on Etsy.`;
    actions.push(el("a", { className: "btn free", href: item.free.url, download: item.free.name, textContent: "Download free" }));
    actions.push(el("a", { className: "btn", href: buy.url, target: "_blank", rel: "noopener", textContent: buy.label }));
  } else {
    $("v-note").textContent = `This design is part of the ${col.name} pack. Get the full-resolution printable files on Etsy.`;
    actions.push(el("a", { className: "btn primary", href: buy.url, target: "_blank", rel: "noopener", textContent: buy.label }));
  }
  $("v-actions").replaceChildren(...actions);
  $("viewer").showModal();
}

function render() {
  renderTabs();
  renderBanner();
  renderGrid();
}

async function start() {
  data = await (await fetch("data.json")).json();
  $("shop-link").href = data.shop_url;
  $("free-only").onchange = (e) => { state.freeOnly = e.target.checked; render(); };
  $("search").oninput = (e) => { state.query = e.target.value; renderGrid(); };
  $("viewer").addEventListener("click", (e) => { if (e.target === $("viewer")) $("viewer").close(); });
  // Shareable links: ?tab=Stickers opens that collection, &free=1 shows free designs only.
  const params = new URLSearchParams(location.search);
  if (data.collections.some((c) => c.name === params.get("tab"))) state.tab = params.get("tab");
  if (params.get("free") === "1") state.freeOnly = $("free-only").checked = true;
  render();
}

start();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
