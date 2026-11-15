import { listSafe, getBusiness, imgSrc, esc } from "./db.js";
import { SEED_PRODUCTS, SEED_GALLERY, DEFAULT_CATEGORIES } from "./config.js";
import { brl, addItem, setQty, removeItem, cartTotal, cartCount, hasUnpriced, itemSubtotal, whatsappUrl } from "./cart.js";

const $ = s => document.querySelector(s);
const KEY = "mundodoce_cart_v1";
let cart = [], products = [], categories = [], active = "Todos", biz = null;
const state = {};  // quantidade escolhida em cada card

try { cart = JSON.parse(localStorage.getItem(KEY)) || []; } catch { cart = []; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch {} };
const money = v => brl(v).replace(/\u00A0/g, " ");
const priceTxt = p => p > 0 ? money(p) : "Sob consulta";
const toast = m => { const t = $("#toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 1800); };

// ---------- Dados ----------
async function load() {
  biz = await getBusiness();
  let p = [], c = [], g = [];
  try { [p, c, g] = await Promise.all([listSafe("products"), listSafe("categories"), listSafe("gallery")]); }
  catch (e) { console.warn("Firestore indisponível, usando catálogo inicial", e); }
  if (!p.length) p = SEED_PRODUCTS.map((x, i) => ({ id: "seed" + i, active: true, ...x }));   // catálogo inicial enquanto o Firestore está vazio
  if (!g.length) g = SEED_GALLERY;
  products = p.filter(x => x.active !== false);
  categories = c.length ? c.map(x => x.name) : DEFAULT_CATEGORIES;
  const used = [...new Set(products.map(x => x.category).filter(Boolean))];
  categories = [...categories.filter(x => used.includes(x)), ...used.filter(x => !categories.includes(x))];
  renderBiz(); renderChips(); renderGrid(); renderGallery(g); renderCart();
  if (products[0]?.image) $("#heroImg").src = imgSrc(products[0].image);
}

function renderBiz() {
  $("#aboutText").textContent = biz.about;
  const wa = `https://wa.me/${biz.whatsapp}`;
  $("#waLink").href = wa; $("#waLabel").textContent = biz.whatsappLabel;
  $("#igLink").href = biz.instagramUrl; $("#igLabel").textContent = "@" + biz.instagram;
  $("#fIg").href = biz.instagramUrl; $("#fIg").textContent = "@" + biz.instagram;
  $("#fWa").href = wa; $("#fWa").textContent = biz.whatsappLabel;
  $("#yr").textContent = new Date().getFullYear();
}

function renderChips() {
  $("#chips").innerHTML = ["Todos", ...categories].map(c => `<button class="chip${c === active ? " on" : ""}" data-c="${esc(c)}">${esc(c)}</button>`).join("");
}

function renderGrid() {
  const list = products.filter(p => active === "Todos" || p.category === active);
  $("#grid").innerHTML = list.length ? list.map(p => {
    const q = state[p.id] || 1;
    return `<article class="card" data-id="${esc(p.id)}">
      <div class="ph"><img src="${esc(imgSrc(p.image))}" alt="${esc(p.name)}" loading="lazy">${p.category ? `<span class="tag">${esc(p.category)}</span>` : ""}</div>
      <div class="cb"><h3>${esc(p.name)}</h3><p>${esc(p.description || "")}</p>
        <div class="price${p.price > 0 ? "" : " ask"}">${priceTxt(Number(p.price))}</div>
        <div class="buy"><div class="qty"><button data-a="dec" aria-label="Diminuir">−</button><span>${q}</span><button data-a="inc" aria-label="Aumentar">+</button></div>
        <button class="btn primary add" data-a="add">Adicionar</button></div></div></article>`;
  }).join("") : `<p class="muted center">Nenhum produto nesta categoria.</p>`;
}

function renderGallery(g) {
  $("#gal").innerHTML = g.map(x => `<img src="${esc(imgSrc(x.url))}" alt="${esc(x.caption || "Foto da Mundo Doce Confeitaria")}" loading="lazy" data-full="${esc(imgSrc(x.url))}">`).join("");
}

// ---------- Carrinho ----------
function renderCart() {
  const n = cartCount(cart), t = cartTotal(cart);
  const badge = $("#cartBadge"); badge.hidden = !n; badge.textContent = n;
  $("#cartBar").hidden = !n; $("#barCount").textContent = `${n} ${n === 1 ? "item" : "itens"}`; $("#barTotal").textContent = hasUnpriced(cart) && !t ? "a combinar" : money(t);
  $("#cartTotal").textContent = money(t);
  $("#cartNote").hidden = !hasUnpriced(cart);
  $("#finish").disabled = !cart.length;
  $("#clearCart").hidden = !cart.length;
  $("#cartList").innerHTML = cart.length ? cart.map(i => `<div class="ci" data-id="${esc(i.id)}">
      <img src="${esc(imgSrc(i.image))}" alt=""><div class="ci-info"><b>${esc(i.name)}</b>
      <small>${i.price > 0 ? money(i.price) + " un." : "Sob consulta"}</small>
      <div class="qty sm"><button data-a="cdec" aria-label="Diminuir">−</button><span>${i.qty}</span><button data-a="cinc" aria-label="Aumentar">+</button></div></div>
      <div class="ci-r"><strong>${i.price > 0 ? money(itemSubtotal(i)) : "—"}</strong><button class="rm" data-a="crm" aria-label="Remover ${esc(i.name)}">Remover</button></div></div>`).join("")
    : `<div class="empty"><p>Seu pedido está vazio.</p><a class="btn primary" href="#produtos" id="goShop">Escolher produtos</a></div>`;
  document.body.classList.toggle("has-bar", n > 0);
}
const openCart = o => { $("#drawer").classList.toggle("open", o); $("#overlay").hidden = !o; $("#drawer").setAttribute("aria-hidden", !o); document.body.classList.toggle("lock", o); };

document.addEventListener("click", e => {
  const el = e.target.closest("[data-a],[data-c],#openCart,#closeCart,#overlay,#cartBar,#finish,#clearCart,#goShop,#burger,#nav a,.masonry img,.lightbox");
  if (!el) return;
  if (el.dataset.c) { active = el.dataset.c; renderChips(); renderGrid(); return; }
  const a = el.dataset.a, id = el.closest("[data-id]")?.dataset.id;
  if (a === "inc" || a === "dec") { state[id] = Math.min(99, Math.max(1, (state[id] || 1) + (a === "inc" ? 1 : -1))); el.parentElement.querySelector("span").textContent = state[id]; return; }
  if (a === "add") { const p = products.find(x => x.id === id); addItem(cart, p, state[id] || 1); toast(`${state[id] || 1}x ${p.name} adicionado`); state[id] = 1; save(); renderGrid(); renderCart(); return; }
  if (a === "cinc" || a === "cdec") { const i = cart.find(x => x.id === id); cart = setQty(cart, id, i.qty + (a === "cinc" ? 1 : -1)); save(); renderCart(); return; }
  if (a === "crm") { cart = removeItem(cart, id); save(); renderCart(); return; }
  switch (el.id) {
    case "openCart": case "cartBar": openCart(true); break;
    case "closeCart": case "overlay": case "goShop": openCart(false); break;
    case "clearCart": if (confirm("Limpar todo o pedido?")) { cart = []; save(); renderCart(); } break;
    case "finish": finish(); break;
    case "burger": document.body.classList.toggle("menu"); break;
    default:
      if (el.matches("#nav a")) document.body.classList.remove("menu");
      if (el.matches(".masonry img")) lightbox(el.dataset.full);
      if (el.classList.contains("lightbox")) el.remove();
  }
});
document.addEventListener("keydown", e => { if (e.key === "Escape") { openCart(false); document.querySelector(".lightbox")?.remove(); } });

function finish() {
  const url = whatsappUrl(cart, biz?.whatsapp);
  if (!url) { toast("Adicione ao menos um produto ao pedido."); return; }
  const w = window.open(url, "_blank", "noopener");
  if (!w) location.href = url;   // popup bloqueado: abre na mesma aba (carrinho fica salvo)
}
function lightbox(src) { const d = document.createElement("div"); d.className = "lightbox"; d.innerHTML = `<img src="${esc(src)}" alt="">`; document.body.appendChild(d); }

renderCart();
load();
