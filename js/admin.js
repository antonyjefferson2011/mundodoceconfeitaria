import { listSafe, create, update, remove, getSetting, setSetting, getBusiness, imgSrc, esc } from "./db.js";
import { IMGBB_DEFAULT_KEY, SEED_PRODUCTS, SEED_GALLERY, DEFAULT_CATEGORIES } from "./config.js";
import { brl } from "./cart.js";

const $ = s => document.querySelector(s);
const B = "../";                                   // prefixo de imagens locais (a página está em /admin/)
const SESSION = "md_admin_ok", KEYSTORE = "md_imgbb_key";
const money = v => brl(v).replace(/\u00A0/g, " ");
const sha = async t => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, "0")).join("");
const toast = (m, bad) => { const t = $("#toast"); t.textContent = m; t.className = "toast show" + (bad ? " bad" : ""); clearTimeout(toast.t); toast.t = setTimeout(() => t.className = "toast", 2600); };
const getKey = () => localStorage.getItem(KEYSTORE) || IMGBB_DEFAULT_KEY;
let view = "dash", P = [], C = [], G = [];

// ---------- Login ----------
async function checkLogin(u, p) {
  let cred = null;
  try { cred = await getSetting("admin"); } catch (e) { throw new Error("Não foi possível acessar o Firebase. Verifique as regras do Firestore e a conexão."); }
  const user = cred?.user || "admin", hash = cred?.hash || await sha("acesso123");
  return u.trim().toLowerCase() === user.toLowerCase() && (await sha(p)) === hash;
}
$("#loginForm").addEventListener("submit", async e => {
  e.preventDefault(); const err = $("#lerr"), btn = e.target.querySelector("button"); err.hidden = true; btn.disabled = true; btn.textContent = "Entrando…";
  try {
    if (await checkLogin($("#lu").value, $("#lp").value)) { sessionStorage.setItem(SESSION, "1"); start(); }
    else { err.textContent = "Usuário ou senha incorretos."; err.hidden = false; }
  } catch (ex) { err.textContent = ex.message; err.hidden = false; }
  btn.disabled = false; btn.textContent = "Entrar";
});
$("#logout").onclick = () => { sessionStorage.removeItem(SESSION); location.reload(); };
if (sessionStorage.getItem(SESSION)) start();

async function start() {
  $("#login").hidden = true; $("#app").hidden = false; await reload(); go(view);
}
async function reload() {
  try { [P, C, G] = await Promise.all([listSafe("products"), listSafe("categories"), listSafe("gallery")]); }
  catch (e) { toast("Erro ao carregar dados: " + e.message, true); }
}

// ---------- Navegação ----------
const titles = { dash: "Dashboard", prod: "Produtos", cat: "Categorias", gal: "Galeria", biz: "Empresa", cfg: "Configurações" };
$("#menu").onclick = e => { const b = e.target.closest("button"); if (b) { go(b.dataset.v); $("#side").classList.remove("open"); } };
$("#toggleSide").onclick = () => $("#side").classList.toggle("open");
function go(v) {
  view = v; $("#title").textContent = titles[v];
  document.querySelectorAll("#menu button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
  ({ dash, prod, cat, gal, biz, cfg })[v]();
}
const catNames = () => [...new Set([...C.map(c => c.name), ...P.map(p => p.category).filter(Boolean)])];

// ---------- Dashboard ----------
function dash() {
  const act = P.filter(p => p.active !== false).length;
  $("#view").innerHTML = `<div class="stats">
    <div class="stat"><b>${P.length}</b><span>Produtos cadastrados</span></div>
    <div class="stat"><b>${act}</b><span>Ativos na vitrine</span></div>
    <div class="stat"><b>${P.length - act}</b><span>Desativados</span></div>
    <div class="stat"><b>${catNames().length}</b><span>Categorias</span></div>
    <div class="stat"><b>${G.length}</b><span>Fotos na galeria</span></div></div>
    ${!P.length ? `<div class="panel"><h3>Comece por aqui</h3><p class="muted" style="margin-bottom:12px">O catálogo está vazio no Firestore. Importe os 8 produtos iniciais (fotos reais da confeitaria, preços em “sob consulta”) e depois ajuste preços e descrições.</p><button class="btn" id="seed">Importar catálogo inicial</button></div>` : ""}
    <div class="panel"><h3>Últimos produtos</h3>${P.slice(-5).reverse().map(rowProd).join("") || '<p class="muted">Nenhum produto ainda.</p>'}</div>
    ${P.some(p => !(p.price > 0)) ? `<div class="panel"><h3>⚠️ Atenção</h3><p class="muted">${P.filter(p => !(p.price > 0)).length} produto(s) sem preço definido aparecem como “Sob consulta” no site.</p></div>` : ""}`;
  $("#seed")?.addEventListener("click", seed);
}
async function seed() {
  const b = $("#seed"); b.disabled = true; b.textContent = "Importando…";
  try {
    if (!C.length) for (const [i, n] of DEFAULT_CATEGORIES.entries()) await create("categories", { name: n, order: i });
    for (const [i, p] of SEED_PRODUCTS.entries()) await create("products", { ...p, active: true, order: i });
    if (!G.length) for (const [i, g] of SEED_GALLERY.entries()) await create("gallery", { ...g, order: i });
    await reload(); toast("Catálogo inicial importado!"); go("prod");
  } catch (e) { toast("Falha ao importar: " + e.message, true); b.disabled = false; b.textContent = "Importar catálogo inicial"; }
}

// ---------- Produtos ----------
const rowProd = p => `<div class="row"><img src="${esc(imgSrc(p.image, B))}" alt="">
  <div class="info"><b>${esc(p.name)}</b><small>${esc(p.category || "Sem categoria")} · ${p.price > 0 ? money(p.price) : "Sob consulta"}</small></div>
  <span class="badge${p.active === false ? " off" : ""}">${p.active === false ? "Inativo" : "Ativo"}</span></div>`;
function prod() {
  $("#view").innerHTML = `<div class="toolbar"><span class="muted">${P.length} produto(s)</span><button class="btn" id="new">+ Novo produto</button></div>
  <div class="panel">${P.map(p => `<div class="row" data-id="${p.id}"><img src="${esc(imgSrc(p.image, B))}" alt="">
    <div class="info"><b>${esc(p.name)}</b><small>${esc(p.category || "Sem categoria")} · ${p.price > 0 ? money(p.price) : "Sob consulta"}</small></div>
    <label class="switch" title="Ativar/desativar"><input type="checkbox" data-a="tg" ${p.active !== false ? "checked" : ""}><i></i></label>
    <div class="acts"><button class="btn alt sm" data-a="ed">Editar</button><button class="btn danger sm" data-a="del">Excluir</button></div></div>`).join("") || '<p class="muted">Nenhum produto. Clique em “Novo produto”.</p>'}</div>`;
  $("#new").onclick = () => prodForm();
}
$("#view").addEventListener("click", async e => {
  const a = e.target.closest("[data-a]")?.dataset.a, id = e.target.closest("[data-id]")?.dataset.id;
  if (a === "ed") prodForm(P.find(p => p.id === id));
  if (a === "del" && confirm("Excluir este produto definitivamente?")) { await act(() => remove("products", id), "Produto excluído"); prod(); }
  if (a === "delg" && confirm("Remover esta foto da galeria?")) { await act(() => remove("gallery", id), "Foto removida"); gal(); }
  if (a === "delc" && confirm("Excluir esta categoria? (os produtos mantêm o nome da categoria)")) { await act(() => remove("categories", id), "Categoria excluída"); cat(); }
  if (a === "renc") { const c = C.find(x => x.id === id), n = prompt("Novo nome da categoria:", c.name)?.trim(); if (n && n !== c.name) { await act(async () => { await update("categories", id, { name: n }); for (const p of P.filter(p => p.category === c.name)) await update("products", p.id, { category: n }); }, "Categoria renomeada"); cat(); } }
});
$("#view").addEventListener("change", async e => {
  if (e.target.dataset.a === "tg") { const id = e.target.closest("[data-id]").dataset.id; await act(() => update("products", id, { active: e.target.checked }), e.target.checked ? "Produto ativado" : "Produto desativado"); }
});
async function act(fn, ok) { try { await fn(); await reload(); toast(ok); } catch (e) { toast("Erro: " + e.message, true); } }

function openModal(html) { $("#modalCard").innerHTML = html; $("#modal").hidden = false; }
const closeModal = () => { $("#modal").hidden = true; };
$("#modal").addEventListener("mousedown", e => { if (e.target.id === "modal") closeModal(); });

async function uploadImg(file) {                   // ImgBB: retorna a URL da imagem
  if (!file) throw new Error("Nenhum arquivo selecionado.");
  if (!file.type.startsWith("image/")) throw new Error("O arquivo precisa ser uma imagem.");
  if (file.size > 32 * 1024 * 1024) throw new Error("Imagem maior que 32 MB.");
  const key = getKey(); if (!key) throw new Error("Configure a API Key do ImgBB em Configurações.");
  const fd = new FormData(); fd.append("image", file);
  let r; try { r = await fetch("https://api.imgbb.com/1/upload?key=" + encodeURIComponent(key), { method: "POST", body: fd }); } catch { throw new Error("Sem conexão com o ImgBB."); }
  const j = await r.json().catch(() => null);
  if (!r.ok || !j?.success) throw new Error(j?.error?.message || "Falha no upload (" + r.status + "). Verifique a API Key.");
  return j.data.display_url || j.data.url;
}

function prodForm(p) {
  const cats = catNames(); let img = p?.image || "";
  openModal(`<h3>${p ? "Editar" : "Novo"} produto</h3><form id="pf" class="form">
    <label class="full">Nome<input name="name" required maxlength="80" value="${esc(p?.name)}"></label>
    <label>Preço (R$) — 0 = sob consulta<input name="price" type="number" min="0" step="0.01" inputmode="decimal" value="${p?.price ?? ""}" required></label>
    <label>Categoria<input name="category" list="cl" value="${esc(p?.category)}" placeholder="Escolha ou digite"><datalist id="cl">${cats.map(c => `<option value="${esc(c)}">`).join("")}</datalist></label>
    <label class="full">Descrição<textarea name="description" maxlength="300">${esc(p?.description)}</textarea></label>
    <div class="full"><img class="preview" id="pv" alt="" ${img ? `src="${esc(imgSrc(img, B))}"` : "hidden"}></div>
    <label class="full">Foto (enviada ao ImgBB)<input type="file" id="file" accept="image/*"></label>
    <label class="full">…ou URL da imagem<input name="image" id="imgurl" placeholder="https://" value="${esc(/^http/.test(img) ? img : "")}"></label>
    <label class="full" style="flex-direction:row;align-items:center;gap:10px"><input type="checkbox" name="active" style="width:auto" ${p?.active === false ? "" : "checked"}> Produto ativo na vitrine</label>
    <p class="err full" id="perr" hidden></p>
    <div class="actions full"><button type="button" class="btn alt" id="cancel">Cancelar</button><button class="btn" id="save">Salvar</button></div></form>`);
  const pv = $("#pv"), perr = $("#perr");
  $("#cancel").onclick = closeModal;
  $("#file").onchange = e => { const f = e.target.files[0]; if (f) { pv.src = URL.createObjectURL(f); pv.hidden = false; } };
  $("#imgurl").oninput = e => { if (e.target.value && !$("#file").files[0]) { pv.src = e.target.value; pv.hidden = false; } };
  $("#pf").onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), btn = $("#save"); perr.hidden = true; btn.disabled = true; btn.textContent = "Salvando…";
    try {
      const file = $("#file").files[0];
      if (file) { btn.textContent = "Enviando foto…"; img = await uploadImg(file); } else if (f.get("image")) img = f.get("image").trim();
      if (!img) throw new Error("Adicione uma foto (upload ou URL).");
      const data = { name: f.get("name").trim(), price: Math.max(0, Number(f.get("price")) || 0), category: f.get("category").trim(), description: f.get("description").trim(), image: img, active: f.get("active") === "on" };
      if (p) await update("products", p.id, data); else await create("products", { ...data, order: P.length });
      const cn = data.category; if (cn && !C.some(c => c.name === cn)) await create("categories", { name: cn, order: C.length });
      await reload(); closeModal(); toast("Produto salvo!"); prod();
    } catch (ex) { perr.textContent = ex.message; perr.hidden = false; btn.disabled = false; btn.textContent = "Salvar"; }
  };
}

// ---------- Categorias ----------
function cat() {
  $("#view").innerHTML = `<div class="panel"><h3>Nova categoria</h3><form id="cf" style="display:flex;gap:10px"><input name="n" required maxlength="40" placeholder="Ex.: Doces, Tortas…"><button class="btn">Adicionar</button></form></div>
  <div class="panel">${C.map(c => `<div class="row" data-id="${c.id}"><div class="info"><b>${esc(c.name)}</b><small>${P.filter(p => p.category === c.name).length} produto(s)</small></div>
    <div class="acts"><button class="btn alt sm" data-a="renc">Renomear</button><button class="btn danger sm" data-a="delc">Excluir</button></div></div>`).join("") || '<p class="muted">Nenhuma categoria.</p>'}</div>`;
  $("#cf").onsubmit = async e => { e.preventDefault(); const n = new FormData(e.target).get("n").trim(); if (C.some(c => c.name.toLowerCase() === n.toLowerCase())) return toast("Categoria já existe", true); await act(() => create("categories", { name: n, order: C.length }), "Categoria criada"); cat(); };
}

// ---------- Galeria ----------
function gal() {
  $("#view").innerHTML = `<div class="panel"><h3>Adicionar fotos</h3><label>Selecione uma ou mais imagens (upload ImgBB)<input type="file" id="gf" accept="image/*" multiple></label><p class="muted" id="gs" style="margin-top:8px"></p></div>
  <div class="panel"><h3>Fotos (${G.length})</h3><div class="gal">${G.map(g => `<figure data-id="${g.id}"><img src="${esc(imgSrc(g.url, B))}" alt="" loading="lazy"><button data-a="delg" aria-label="Remover">🗑</button></figure>`).join("") || '<p class="muted">Galeria vazia.</p>'}</div></div>`;
  $("#gf").onchange = async e => {
    const files = [...e.target.files]; let ok = 0;
    for (const [i, f] of files.entries()) {
      $("#gs").textContent = `Enviando ${i + 1} de ${files.length}…`;
      try { const url = await uploadImg(f); await create("gallery", { url, caption: "", order: G.length + ok }); ok++; } catch (ex) { toast(`${f.name}: ${ex.message}`, true); }
    }
    await reload(); toast(`${ok} foto(s) adicionada(s)`); gal();
  };
}

// ---------- Empresa ----------
async function biz() {
  const b = await getBusiness();
  $("#view").innerHTML = `<div class="panel"><form id="bf" class="form">
    <label>Nome<input name="name" value="${esc(b.name)}" required></label>
    <label>WhatsApp (com DDI, só números)<input name="whatsapp" inputmode="numeric" value="${esc(b.whatsapp)}" required></label>
    <label>WhatsApp (como exibir)<input name="whatsappLabel" value="${esc(b.whatsappLabel)}"></label>
    <label>Instagram (sem @)<input name="instagram" value="${esc(b.instagram)}"></label>
    <label class="full">Link do Instagram<input name="instagramUrl" value="${esc(b.instagramUrl)}"></label>
    <label class="full">Texto “Sobre”<textarea name="about" maxlength="500">${esc(b.about)}</textarea></label>
    <div class="actions full"><button class="btn">Salvar informações</button></div></form></div>`;
  $("#bf").onsubmit = async e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); d.whatsapp = d.whatsapp.replace(/\D/g, ""); await act(() => setSetting("business", d), "Informações salvas"); };
}

// ---------- Configurações ----------
async function cfg() {
  const cred = (await getSetting("admin").catch(() => null)) || {};
  $("#view").innerHTML = `<div class="panel"><h3>ImgBB — API Key</h3><form id="kf" class="form"><label class="full">API Key<input name="k" value="${esc(getKey())}" required></label>
    <p class="muted full">Salva neste navegador. Obtenha em api.imgbb.com.</p><div class="actions full"><button type="button" class="btn alt" id="kt">Testar</button><button class="btn">Salvar chave</button></div></form></div>
  <div class="panel"><h3>Acesso ao painel</h3><form id="af" class="form"><label>Usuário<input name="u" value="${esc(cred.user || "admin")}" required></label>
    <label>Nova senha<input name="p" type="password" minlength="6" placeholder="mín. 6 caracteres" required autocomplete="new-password"></label>
    <div class="actions full"><button class="btn">Alterar acesso</button></div></form></div>`;
  $("#kf").onsubmit = e => { e.preventDefault(); localStorage.setItem(KEYSTORE, new FormData(e.target).get("k").trim()); toast("Chave salva"); };
  $("#kt").onclick = async () => {   // envia um PNG 1x1 para validar a chave
    const k = $("#kf").k.value.trim(); localStorage.setItem(KEYSTORE, k);
    const c = document.createElement("canvas"); c.width = c.height = 1; c.getContext("2d").fillStyle = "#E0577F"; c.getContext("2d").fillRect(0, 0, 1, 1);
    try { await uploadImg(await new Promise(r => c.toBlob(b => r(new File([b], "t.png", { type: "image/png" }))))); toast("Chave válida ✔"); } catch (ex) { toast(ex.message, true); }
  };
  $("#af").onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target); await act(async () => setSetting("admin", { user: f.get("u").trim(), hash: await sha(f.get("p")) }), "Acesso atualizado"); e.target.p.value = ""; };
}
