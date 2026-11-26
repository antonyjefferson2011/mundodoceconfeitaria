import { imgSrc, esc } from "./util.js";
import { DEFAULT_BUSINESS } from "./config.js";
let dbMod = null;
const getDb = () => dbMod || (dbMod = import("./db.js"));
import { SEED_PRODUCTS, SEED_GALLERY, DEFAULT_CATEGORIES } from "./config.js";
import {
  brl, brDate, addItem, setQty, removeItem, cartTotal, cartCount, hasUnpriced,
  itemSubtotal, whatsappUrl, orderCode
} from "./cart.js";

const $ = (s, r = document) => r.querySelector(s);
const KEY = "mundodoce_cart_v1";
const INFO_KEY = "mundodoce_info_v1";

let cart = [];
let products = [];
let categories = [];
let active = "Todos";
let biz = null;
let agenda = { blocked: [] };
const qty = {};            // quantidade escolhida em cada card
const chosen = {};         // opção (tamanho) escolhida em cada card
let info = {};
const sending = { busy: false };

try { cart = JSON.parse(localStorage.getItem(KEY)) || []; } catch { cart = []; }
try { info = JSON.parse(localStorage.getItem(INFO_KEY)) || {}; } catch { info = {}; }

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch {} };
const saveInfo = () => { try { localStorage.setItem(INFO_KEY, JSON.stringify(info)); } catch {} };
const money = v => brl(v).replace(/\u00A0/g, " ");
const priceTxt = p => p > 0 ? money(p) : "Sob consulta";
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

let toastTimer;
function toast(message) {
  const t = $("#toast");
  t.textContent = message;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}

/* ---------------- dados ---------------- */
const CACHE_KEY = "md_cache_v1";
function paint(p, c, g, b, ag) {
  biz = b;
  agenda = ag || agenda || { blocked: [] };
  if (!p.length) p = SEED_PRODUCTS.map((x, i) => ({ id: "seed" + i, active: true, ...x }));
  if (!g.length) g = SEED_GALLERY;
  products = p.filter(x => x.active !== false);
  const used = [...new Set(products.map(x => x.category).filter(Boolean))];
  categories = c.length ? c.map(x => x.name) : DEFAULT_CATEGORIES;
  categories = [...categories.filter(x => used.includes(x)), ...used.filter(x => !categories.includes(x))];
  applyBusiness();
  renderFeatured();
  renderChips();
  renderGrid();
  renderGallery(g);
  renderCart();
  setupDateInput();
}

async function load() {
  // 1) mostra já: cache da última visita ou catálogo inicial (sem esperar o Firebase)
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch {}
  agenda = { blocked: [] };
  if (cached) paint(cached.p || [], cached.c || [], cached.g || [], { ...DEFAULT_BUSINESS, ...(cached.b || {}) }, cached.a);
  else paint([], [], [], { ...DEFAULT_BUSINESS }, agenda);

  // 2) atualiza em segundo plano com os dados reais
  try {
    const db = await getDb();
    const [b, p, c, g, a] = await Promise.all([
      db.getBusiness(),
      db.listSafe("products"), db.listSafe("categories"), db.listSafe("gallery"),
      db.getAgenda().catch(() => ({ blocked: [] }))
    ]);
    paint(p, c, g, b, a);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ p, c, g, b, a })); } catch {}
  } catch (e) {
    console.warn("Firestore indisponível, usando o catálogo salvo/inicial", e);
  }
}

function applyBusiness() {
  const wa = `https://wa.me/${biz.whatsapp}`;
  $("#aboutText").textContent = biz.about;
  $("#waLink").href = wa;
  $("#waLabel").textContent = biz.whatsappLabel;
  $("#igLink").href = biz.instagramUrl;
  $("#igLabel").textContent = "@" + biz.instagram;
  $("#fIg").href = biz.instagramUrl;
  $("#fIg").textContent = "Instagram";
  $("#fWa").href = wa;
  $("#fWa").textContent = "WhatsApp";
  $("#yr").textContent = new Date().getFullYear();

  const hero = products.find(p => p.image);
  if (hero) {
    const img = $("#heroImg");
    img.src = imgSrc(hero.image);
    img.alt = hero.name;
  }
}

const optionsOf = p => Array.isArray(p.options) ? p.options.filter(o => o && o.label) : [];

/* ---------------- cards ---------------- */
function cardHTML(p) {
  const q = qty[p.id] || 1;
  const image = p.image ? imgSrc(p.image) : "";
  const opts = optionsOf(p);
  const sel = chosen[p.id] ?? (opts[0]?.label || "");
  const price = opts.length && opts.find(o => o.label === sel)?.price > 0
    ? opts.find(o => o.label === sel).price
    : Number(p.price) || 0;

  return `<article class="card" data-id="${esc(p.id)}" data-reveal>
    <div class="card-media">
      ${image ? `<img src="${esc(image)}" alt="${esc(p.name)}" loading="lazy" decoding="async">` : ""}
      ${p.category ? `<span class="card-tag">${esc(p.category)}</span>` : ""}
      ${p.christmas ? `<span class="card-tag card-tag--xmas">Natal</span>` : ""}
    </div>
    <div class="card-body">
      <h3>${esc(p.name)}</h3>
      <p class="card-desc">${esc(p.description || "")}</p>
      ${opts.length ? `<label class="card-opt">
        <span>Tamanho</span>
        <select data-a="opt" aria-label="Tamanho de ${esc(p.name)}">
          ${opts.map(o => `<option value="${esc(o.label)}"${o.label === sel ? " selected" : ""}>${esc(o.label)}${o.price > 0 ? " · " + money(o.price) : ""}</option>`).join("")}
        </select>
      </label>` : ""}
      <p class="card-price${price > 0 ? "" : " ask"}">${priceTxt(price)}</p>
      <div class="card-actions">
        <div class="qty" role="group" aria-label="Quantidade de ${esc(p.name)}">
          <button type="button" data-a="dec" aria-label="Diminuir quantidade">−</button>
          <span aria-live="polite">${q}</span>
          <button type="button" data-a="inc" aria-label="Aumentar quantidade">+</button>
        </div>
        <button type="button" class="btn-add" data-a="add">Adicionar</button>
      </div>
    </div>
  </article>`;
}

function renderFeatured() {
  const marked = products.filter(p => p.christmas && p.image);
  const picks = (marked.length ? marked : products.filter(p => p.image)).slice(0, 3);
  const el = $("#featuredGrid");
  if (!picks.length) { el.closest("section").hidden = true; return; }
  el.innerHTML = picks.map(cardHTML).join("");
  setupReveal(el);
}

function renderChips() {
  $("#chips").innerHTML = ["Todos", ...categories]
    .map(c => `<button type="button" class="chip${c === active ? " on" : ""}" data-c="${esc(c)}" aria-pressed="${c === active}">${esc(c)}</button>`)
    .join("");
}

function renderGrid() {
  const list = products.filter(p => active === "Todos" || p.category === active);
  const grid = $("#grid");
  grid.innerHTML = list.length
    ? list.map(cardHTML).join("")
    : `<p class="empty-note">Ainda não há produtos nesta categoria. Fale com a gente no WhatsApp para ver o que está saindo do forno.</p>`;
  setupReveal(grid);
}

function renderGallery(items) {
  $("#gal").innerHTML = items.map((x, i) => {
    const src = imgSrc(x.url);
    return `<button type="button" data-full="${esc(src)}" aria-label="Ampliar foto ${i + 1}">
      <img src="${esc(src)}" alt="${esc(x.caption || "Foto da Mundo Doce Confeitaria")}" loading="lazy" decoding="async">
      ${x.caption ? `<span class="gal-cap">${esc(x.caption)}</span>` : ""}
    </button>`;
  }).join("");
}

/* ---------------- pedido ---------------- */
function renderCart() {
  const n = cartCount(cart);
  const t = cartTotal(cart);
  const allUnpriced = !!n && !t && hasUnpriced(cart);

  const badge = $("#cartBadge");
  badge.hidden = !n;
  badge.textContent = n;

  $("#cartBar").hidden = !n;
  $("#barCount").textContent = `${n} ${n === 1 ? "item" : "itens"}`;
  $("#barTotal").textContent = allUnpriced ? "a combinar" : money(t);

  $("#cartTotal").textContent = allUnpriced ? "A combinar" : money(t);
  $("#cartTotal").classList.toggle("is-ask", allUnpriced);
  $("#cartNote").hidden = !hasUnpriced(cart);
  $("#finish").disabled = !cart.length;
  $("#clearCart").hidden = !cart.length;
  $("#orderForm").hidden = !cart.length;
  $(".drawer-foot").classList.toggle("empty-cart", !cart.length);

  $("#cartList").innerHTML = cart.length
    ? cart.map(i => `<div class="ci" data-id="${esc(i.key || i.id)}">
        ${i.image ? `<img src="${esc(imgSrc(i.image))}" alt="">` : ""}
        <div class="ci-info">
          <b>${esc(i.name)}</b>
          ${i.option ? `<span class="ci-opt">${esc(i.option)}</span>` : ""}
          <small>${i.price > 0 ? money(i.price) + " un." : "Sob consulta"}</small>
          <div class="qty sm" role="group" aria-label="Quantidade de ${esc(i.name)}">
            <button type="button" data-a="cdec" aria-label="Diminuir">−</button>
            <span>${i.qty}</span>
            <button type="button" data-a="cinc" aria-label="Aumentar">+</button>
          </div>
        </div>
        <div class="ci-r">
          <strong>${i.price > 0 ? money(itemSubtotal(i)) : "<em>a combinar</em>"}</strong>
          <button type="button" class="rm" data-a="crm" aria-label="Remover ${esc(i.name)}">Remover</button>
        </div>
      </div>`).join("")
    : `<div class="empty">
        <p>Seu pedido está vazio.<br>Escolha um doce no cardápio para começar.</p>
        <a class="btn btn-primary" href="#cardapio" id="goShop">Ir para o cardápio</a>
      </div>`;

  renderSummary();
  document.body.classList.toggle("has-bar", n > 0);
}

function renderSummary() {
  const n = cartCount(cart);
  const date = $("#orderNoDate")?.checked ? "data a combinar" : (info.date ? brDate(info.date) : "");
  const parts = [`${n} ${n === 1 ? "item" : "itens"}`];
  if (date) parts.push(date);
  if (info.fulfillment) parts.push(info.fulfillment);
  $("#orderSummary").textContent = cart.length ? parts.join(" · ") : "";
}

let lastFocus = null;
function openCart(open) {
  const drawer = $("#drawer");
  drawer.classList.toggle("open", open);
  drawer.setAttribute("aria-hidden", String(!open));
  $("#overlay").hidden = !open;
  document.body.classList.toggle("lock", open);
  if (open) {
    lastFocus = document.activeElement;
    setTimeout(() => drawer.focus({ preventScroll: true }), 60);
  } else if (lastFocus && lastFocus.isConnected) {
    lastFocus.focus({ preventScroll: true });
  }
}

/* ---------------- formulário ---------------- */
function setupDateInput() {
  const date = $("#orderDate");
  if (!date) return;
  date.min = todayISO();
  date.value = info.date || "";
  $("#orderNoDate").checked = !!info.noDate;
  date.disabled = !!info.noDate;
  $("#orderFulfillment").value = info.fulfillment || "Retirada";
  $("#orderName").value = info.name || "";
  $("#orderPhone").value = info.phone || "";
  $("#orderNotes").value = info.notes || "";
  checkDate();
}

function blockedDate(iso) {
  return Array.isArray(agenda.blocked) && agenda.blocked.includes(iso);
}

function checkDate() {
  const date = $("#orderDate");
  const warn = $("#dateWarning");
  const iso = date.value;
  let message = "";
  if (iso && iso < todayISO()) message = "Escolha uma data a partir de hoje.";
  else if (iso && blockedDate(iso)) message = "Essa data não está disponível na agenda. Escolha outra ou fale com a gente no WhatsApp.";
  warn.hidden = !message;
  warn.textContent = message;
  date.classList.toggle("invalid", !!message);
  date.setAttribute("aria-invalid", String(!!message));
  renderSummary();
  return !message;
}

async function finish() {
  if (!cart.length) { toast("Adicione ao menos um doce ao pedido."); return; }
  if (sending.busy) return;

  const name = $("#orderName").value.trim();
  const phone = $("#orderPhone").value.trim();
  const noDate = $("#orderNoDate").checked;
  const date = noDate ? "" : $("#orderDate").value;
  const fulfillment = $("#orderFulfillment").value;
  const notes = $("#orderNotes").value.trim();

  if (!name) return focusField("#orderName", "Informe seu nome para a encomenda.");
  if (phone.replace(/\D/g, "").length < 10) return focusField("#orderPhone", "Informe um WhatsApp com DDD para contato.");
  if (!noDate && !date) return focusField("#orderDate", "Escolha a data da encomenda ou marque “quero combinar”.");
  if (date && !checkDate()) return focusField("#orderDate", "Confira a data escolhida.");

  info = { name, phone, date, noDate, fulfillment, notes };
  saveInfo();
  renderSummary();

  const items = cart.map(i => ({
    id: i.id, name: i.name, option: i.option || "", qty: i.qty, price: i.price, image: i.image || ""
  }));

  sending.busy = true;
  const btn = $("#finish");
  btn.disabled = true;
  btn.classList.add("sending");

  // Registra a solicitação no painel (se o Firestore permitir). O WhatsApp abre de qualquer forma.
  try {
    await (await getDb()).createOrder({
      code: orderCode(),
      name, phone, date, noDate, fulfillment, notes,
      items, count: cartCount(cart), total: cartTotal(cart),
      createdAtClient: Date.now()
    });
  } catch (e) {
    console.warn("Não foi possível registrar o pedido no painel:", e);
  }

  const url = whatsappUrl(cart, biz?.whatsapp || "5586999785285", info);
  if (!url) { sending.busy = false; btn.disabled = false; btn.classList.remove("sending"); return; }

  const w = window.open(url, "_blank", "noopener");
  if (!w) location.href = url;

  toast("Pedido preparado! Confirme o envio no WhatsApp.");
  cart = [];
  save();
  renderCart();
  sending.busy = false;
  btn.classList.remove("sending");
}

function focusField(sel, message) {
  toast(message);
  if (!$("#drawer").classList.contains("open")) openCart(true);
  const el = $(sel);
  setTimeout(() => {
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
  }, 80);
}

/* ---------------- interações ---------------- */
const syncQty = id => {
  document.querySelectorAll(`[data-id="${CSS.escape(id)}"] .qty span`).forEach(s => { s.textContent = qty[id] || 1; });
};

document.addEventListener("click", e => {
  const el = e.target.closest("[data-a],[data-c],[data-full],#openCart,#closeCart,#overlay,#cartBar,#finish,#clearCart,#goShop,#burger, nav#nav a, .lightbox");
  if (!el) return;

  if (el.dataset.c) { active = el.dataset.c; renderChips(); renderGrid(); return; }

  const action = el.dataset.a;
  const holder = el.closest("[data-id]");
  const key = holder?.dataset.id;

  if (action === "inc" || action === "dec") {
    qty[key] = Math.min(99, Math.max(1, (qty[key] || 1) + (action === "inc" ? 1 : -1)));
    syncQty(key);
    return;
  }

  if (action === "add") {
    const p = products.find(x => x.id === key);
    if (!p) return;
    const sel = holder.querySelector('[data-a="opt"]');
    const option = sel ? sel.value : "";
    const opt = optionsOf(p).find(o => o.label === option);
    const price = opt && opt.price > 0 ? opt.price : (Number(p.price) || 0);
    const amount = qty[key] || 1;

    addItem(cart, { ...p, price }, amount, option);
    save();
    qty[key] = 1;
    syncQty(key);
    renderCart();
    toast(amount > 1 ? `${amount}x ${p.name} no pedido` : `${p.name} no pedido`);

    const btn = holder.querySelector('[data-a="add"]');
    if (btn) {
      btn.classList.add("done");
      btn.textContent = "Adicionado ✓";
      setTimeout(() => { btn.classList.remove("done"); btn.textContent = "Adicionar"; }, 1300);
    }
    return;
  }

  if (action === "cinc" || action === "cdec") {
    const item = cart.find(x => (x.key || x.id) === key);
    if (!item) return;
    const next = item.qty + (action === "cinc" ? 1 : -1);
    cart = setQty(cart, key, next);
    save();
    renderCart();
    return;
  }

  if (action === "crm") {
    cart = removeItem(cart, key);
    save();
    renderCart();
    toast("Item removido do pedido.");
    return;
  }

  if (el.dataset.full) { lightbox(el.dataset.full, el.querySelector("img")?.alt || ""); return; }

  switch (el.id) {
    case "openCart": case "cartBar": openCart(true); break;
    case "closeCart": case "overlay": case "goShop": openCart(false); break;
    case "clearCart":
      if (confirm("Limpar todo o pedido?")) { cart = []; save(); renderCart(); }
      break;
    case "finish": finish(); break;
    case "burger":
      document.body.classList.toggle("menu");
      $("#burger").setAttribute("aria-expanded", String(document.body.classList.contains("menu")));
      break;
    default:
      if (el.matches("nav#nav a")) {
        document.body.classList.remove("menu");
        $("#burger").setAttribute("aria-expanded", "false");
      }
      if (el.classList.contains("lightbox")) closeLightbox();
  }
});

// selects de tamanho atualizam preço e resumo do card
document.addEventListener("change", e => {
  const sel = e.target.closest('[data-a="opt"]');
  if (!sel) return;
  const holder = sel.closest("[data-id]");
  const p = products.find(x => x.id === holder.dataset.id);
  if (!p) return;
  chosen[p.id] = sel.value;
  const opt = optionsOf(p).find(o => o.label === sel.value);
  const price = opt && opt.price > 0 ? opt.price : (Number(p.price) || 0);
  const priceEl = holder.querySelector(".card-price");
  priceEl.textContent = priceTxt(price);
  priceEl.classList.toggle("ask", !(price > 0));
});

function lightbox(src, alt) {
  const box = document.createElement("div");
  box.className = "lightbox";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", alt || "Foto ampliada");
  box.innerHTML = `<img src="${esc(src)}" alt="${esc(alt)}">
    <button type="button" class="lightbox-close" aria-label="Fechar foto">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
    </button>`;
  box.querySelector("button").addEventListener("click", ev => { ev.stopPropagation(); closeLightbox(); });
  document.body.appendChild(box);
  document.body.classList.add("lock");
  box.querySelector("button").focus();
}
function closeLightbox() {
  document.querySelector(".lightbox")?.remove();
  if (!$("#drawer").classList.contains("open")) document.body.classList.remove("lock");
}

document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    closeLightbox();
    openCart(false);
    document.body.classList.remove("menu");
    $("#burger").setAttribute("aria-expanded", "false");
  }
  if (e.key === "Tab" && $("#drawer").classList.contains("open")) {
    const f = $("#drawer").querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), textarea, select');
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

// campos do pedido
$("#orderName").addEventListener("input", e => { info.name = e.target.value; saveInfo(); });
$("#orderPhone").addEventListener("input", e => { info.phone = e.target.value; saveInfo(); });
$("#orderNotes").addEventListener("input", e => { info.notes = e.target.value; saveInfo(); });
$("#orderFulfillment").addEventListener("change", e => { info.fulfillment = e.target.value; saveInfo(); renderSummary(); });
$("#orderDate").addEventListener("change", e => {
  info.date = e.target.value;
  if (e.target.value) { $("#orderNoDate").checked = false; info.noDate = false; }
  saveInfo();
  checkDate();
});
$("#orderNoDate").addEventListener("change", e => {
  info.noDate = e.target.checked;
  const date = $("#orderDate");
  date.disabled = e.target.checked;
  if (e.target.checked) date.value = "";
  else if (info.date) date.value = info.date;
  saveInfo();
  checkDate();
});

// header com sombra ao rolar
const onScroll = () => $("#top").classList.toggle("scrolled", window.scrollY > 8);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

// revelar ao rolar
const revealObserver = "IntersectionObserver" in window && !reduced
  ? new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 })
  : null;

function setupReveal(root = document) {
  root.querySelectorAll("[data-reveal]:not(.in)").forEach((node, i) => {
    if (!revealObserver) { node.classList.add("in"); return; }
    node.style.transitionDelay = `${Math.min(i % 6, 5) * 60}ms`;
    revealObserver.observe(node);
  });
}

setupDateInput();
renderCart();
setupReveal();
load();
