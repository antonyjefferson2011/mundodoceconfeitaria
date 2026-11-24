import { listSafe, getBusiness, imgSrc, esc } from "./db.js";
import { SEED_PRODUCTS, SEED_GALLERY, DEFAULT_CATEGORIES } from "./config.js";
import { brl, addItem, setQty, removeItem, cartTotal, cartCount, hasUnpriced, itemSubtotal, whatsappUrl, enquiryUrl } from "./cart.js";

const $ = (s, r = document) => r.querySelector(s);
const KEY = "mundodoce_cart_v1";
const INFO_KEY = "mundodoce_info_v1";

let cart = [];
let products = [];
let categories = [];
let active = "Todos";
let biz = null;
const qty = {}; // quantidade escolhida em cada card

try { cart = JSON.parse(localStorage.getItem(KEY)) || []; } catch { cart = []; }
try { var info = JSON.parse(localStorage.getItem(INFO_KEY)) || {}; } catch { info = {}; }

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch {} };
const saveInfo = () => { try { localStorage.setItem(INFO_KEY, JSON.stringify(info)); } catch {} };
const money = v => brl(v).replace(/\u00A0/g, " ");
const priceTxt = p => p > 0 ? money(p) : "Sob consulta";
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let toastTimer;
function toast(message) {
  const t = $("#toast");
  t.textContent = message;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}

/* ---------------- dados ---------------- */
async function load() {
  biz = await getBusiness();
  let p = [], c = [], g = [];
  try {
    [p, c, g] = await Promise.all([listSafe("products"), listSafe("categories"), listSafe("gallery")]);
  } catch (e) {
    console.warn("Firestore indisponível, usando o catálogo inicial", e);
  }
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

  $("#orderBtn").href = enquiryUrl(biz.whatsapp, "Olá! Queria fazer uma encomenda de Natal na Mundo Doce Confeitaria. Pode me contar como funciona?");
  $("#noticeLink").href = enquiryUrl(biz.whatsapp, "Olá! Vi no site que as encomendas de Natal estão abertas. Queria saber as opções.");
  $("#giftBtn").href = enquiryUrl(biz.whatsapp, "Olá! Queria montar um kit de Natal com os doces da Mundo Doce. Pode me ajudar?");
  $("#closingBtn").href = enquiryUrl(biz.whatsapp, "Olá! Queria encomendar doces para o Natal. Podemos combinar?");
  $("#fWa").href = wa;

  const hero = products.find(p => p.image);
  if (hero) {
    const img = $("#heroImg");
    img.src = imgSrc(hero.image);
    img.alt = hero.name;
  }
}

/* ---------------- cards ---------------- */
function cardHTML(p) {
  const q = qty[p.id] || 1;
  const image = p.image ? imgSrc(p.image) : "";
  return `<article class="card" data-id="${esc(p.id)}" data-reveal>
    <div class="card-media">
      ${image ? `<img src="${esc(image)}" alt="${esc(p.name)}" loading="lazy" decoding="async">` : ""}
      ${p.category ? `<span class="card-tag">${esc(p.category)}</span>` : ""}
    </div>
    <div class="card-body">
      <h3>${esc(p.name)}</h3>
      <p class="card-desc">${esc(p.description || "")}</p>
      <p class="card-price${p.price > 0 ? "" : " ask"}">${priceTxt(Number(p.price))}</p>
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
  const picks = products.filter(p => p.image).slice(0, 3);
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
    </button>`;
  }).join("");
}

/* ---------------- pedido ---------------- */
function renderCart() {
  const n = cartCount(cart);
  const t = cartTotal(cart);
  const badge = $("#cartBadge");
  badge.hidden = !n;
  badge.textContent = n;
  const allUnpriced = !!n && !t && hasUnpriced(cart);

  $("#cartBar").hidden = !n;
  $("#barCount").textContent = `${n} ${n === 1 ? "item" : "itens"}`;
  $("#barTotal").textContent = !t && hasUnpriced(cart) ? "a combinar" : money(t);

  $("#cartTotal").textContent = allUnpriced ? "A combinar" : money(t);
  $("#cartTotal").classList.toggle("is-ask", allUnpriced);
  $("#cartNote").hidden = !hasUnpriced(cart);
  $("#finish").disabled = !cart.length;
  $("#clearCart").hidden = !cart.length;
  $(".drawer-foot").classList.toggle("empty-cart", !cart.length);

  $("#cartList").innerHTML = cart.length
    ? cart.map(i => `<div class="ci" data-id="${esc(i.id)}">
        ${i.image ? `<img src="${esc(imgSrc(i.image))}" alt="">` : ""}
        <div class="ci-info">
          <b>${esc(i.name)}</b>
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
        <a class="btn btn-primary" href="#cardapio" id="goShop">Ver cardápio</a>
      </div>`;

  document.body.classList.toggle("has-bar", n > 0);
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
    setTimeout(() => $("#closeCart").focus({ preventScroll: true }), 60);
  } else if (lastFocus && lastFocus.isConnected) {
    lastFocus.focus({ preventScroll: true });
  }
}

function finish() {
  if (!cart.length) { toast("Adicione ao menos um doce ao pedido."); return; }
  const name = ($("#orderName").value || "").trim();
  if (!name) {
    toast("Informe seu nome para a encomenda.");
    if (!$("#drawer").classList.contains("open")) openCart(true);
    $("#orderName").focus({ preventScroll: true });
    $("#orderName").scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    return;
  }
  info.name = name;
  info.notes = ($("#orderNotes").value || "").trim();
  saveInfo();
  const url = whatsappUrl(cart, biz?.whatsapp || "5586999785285", info);
  if (!url) return;
  const w = window.open(url, "_blank", "noopener");
  if (!w) location.href = url; // popup bloqueado: abre na mesma aba (o pedido fica salvo)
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
  const id = el.closest("[data-id]")?.dataset.id;

  if (action === "inc" || action === "dec") {
    qty[id] = Math.min(99, Math.max(1, (qty[id] || 1) + (action === "inc" ? 1 : -1)));
    syncQty(id);
    return;
  }

  if (action === "add") {
    const p = products.find(x => x.id === id);
    if (!p) return;
    const amount = qty[id] || 1;
    addItem(cart, p, amount);
    save();
    qty[id] = 1;
    syncQty(id);
    renderCart();
    toast(amount > 1 ? `${amount}x ${p.name} no pedido` : `${p.name} no pedido`);
    const btn = el.closest("[data-id]")?.querySelector('[data-a="add"]');
    if (btn) {
      btn.classList.add("done");
      btn.textContent = "Adicionado ✓";
      setTimeout(() => { btn.classList.remove("done"); btn.textContent = "Adicionar"; }, 1300);
    }
    return;
  }

  if (action === "cinc" || action === "cdec") {
    const item = cart.find(x => x.id === id);
    if (!item) return;
    const next = item.qty + (action === "cinc" ? 1 : -1);
    cart = setQty(cart, id, next);
    save();
    renderCart();
    if (!cart.length && next <= 0) toast("Pedido vazio.");
    return;
  }

  if (action === "crm") {
    cart = removeItem(cart, id);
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
    const f = $("#drawer").querySelectorAll('button:not([disabled]), a[href], input, textarea');
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

// formulário do pedido
$("#orderName").value = info.name || "";
$("#orderNotes").value = info.notes || "";
$("#orderName").addEventListener("input", e => { info.name = e.target.value; saveInfo(); });
$("#orderNotes").addEventListener("input", e => { info.notes = e.target.value; saveInfo(); });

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
  const nodes = root.querySelectorAll("[data-reveal]:not(.in)");
  nodes.forEach((node, i) => {
    if (!revealObserver) { node.classList.add("in"); return; }
    node.style.transitionDelay = `${Math.min(i % 6, 5) * 60}ms`;
    revealObserver.observe(node);
  });
}

renderCart();
setupReveal();
load();
