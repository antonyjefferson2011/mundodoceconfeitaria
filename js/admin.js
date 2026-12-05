import {
  listSafe, create, update, remove, getSetting, setSetting, getBusiness,
  listOrders, updateOrder, getAgenda, setAgenda, imgSrc, esc
} from "./db.js";
import { IMGBB_DEFAULT_KEY, SEED_PRODUCTS, SEED_GALLERY, DEFAULT_CATEGORIES } from "./config.js";
import { brl, brDate } from "./cart.js";
import { mountStudio } from "./studio.js?v=2026x";

const $ = s => document.querySelector(s);
const B = "../";                                   // prefixo de imagens locais (a página está em /admin/)
const SESSION = "md_admin_ok", KEYSTORE = "md_imgbb_key";
const money = v => brl(v).replace(/\u00A0/g, " ");
const sha = async t => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, "0")).join("");
const toast = (m, bad) => {
  const t = $("#toast");
  t.textContent = m;
  t.className = "toast show" + (bad ? " bad" : "");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.className = "toast", 2800);
};
const getKey = () => localStorage.getItem(KEYSTORE) || IMGBB_DEFAULT_KEY;

let view = "dash";
let P = [], C = [], G = [], O = [];
let agenda = { blocked: [] };
let ordersError = null;
let agendaError = null;

const STATUS = {
  recebido: "Recebido",
  confirmado: "Confirmado",
  producao: "Em produção",
  concluido: "Concluído",
  cancelado: "Cancelado"
};
const STATUS_ORDER = ["recebido", "confirmado", "producao", "concluido", "cancelado"];
const statusOf = o => STATUS[o.status] ? o.status : "recebido";

// ---------- datas ----------
const pad = n => String(n).padStart(2, "0");
const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayISO = () => isoOf(new Date());
const orderDate = o => o.date ? brDate(o.date) : "A combinar";
const stamp = o => o.createdAt?.toDate ? o.createdAt.toDate() : (o.createdAtClient ? new Date(o.createdAtClient) : null);
const fmtStamp = o => {
  const d = stamp(o);
  return d ? d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
};
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const weekdayShort = d => ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][d.getDay()];
const monthName = d => {
  const s = d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// ---------- login ----------
async function checkLogin(u, p) {
  let cred = null;
  try { cred = await getSetting("admin"); } catch (e) { throw new Error("Não foi possível acessar o Firebase. Verifique as regras do Firestore e a conexão."); }
  const user = cred?.user || "admin", hash = cred?.hash || await sha("acesso123");
  return u.trim().toLowerCase() === user.toLowerCase() && (await sha(p)) === hash;
}
$("#loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const err = $("#lerr"), btn = e.target.querySelector("button");
  err.hidden = true; btn.disabled = true; btn.textContent = "Entrando…";
  try {
    if (await checkLogin($("#lu").value, $("#lp").value)) { sessionStorage.setItem(SESSION, "1"); start(); }
    else { err.textContent = "Usuário ou senha incorretos."; err.hidden = false; }
  } catch (ex) { err.textContent = ex.message; err.hidden = false; }
  btn.disabled = false; btn.textContent = "Entrar";
});
$("#logout").onclick = () => { sessionStorage.removeItem(SESSION); location.reload(); };
if (sessionStorage.getItem(SESSION)) start();

async function start() {
  $("#login").hidden = true;
  $("#app").hidden = false;
  await reload();
  go(view);
}

async function reload() {
  try {
    [P, C, G] = await Promise.all([listSafe("products"), listSafe("categories"), listSafe("gallery")]);
  } catch (e) {
    toast("Erro ao carregar catálogo: " + e.message, true);
  }
  try {
    O = await listOrders();
    ordersError = null;
  } catch (e) {
    O = [];
    ordersError = e?.code === "permission-denied"
      ? "O Firestore ainda não permite ler a coleção “orders”."
      : "Não foi possível carregar os pedidos (" + (e?.message || "erro") + ").";
  }
  try {
    agenda = await getAgenda();
    agendaError = null;
  } catch (e) {
    agenda = { blocked: [] };
    agendaError = "Não foi possível carregar as datas bloqueadas.";
  }
  updateNavCount();
}

function updateNavCount() {
  const n = O.filter(o => statusOf(o) === "recebido").length;
  const el = $("#navOrders");
  el.hidden = !n;
  el.textContent = n;
}

// ---------- navegação ----------
const titles = {
  dash: ["Dashboard", "Resumo dos pedidos e da agenda"],
  orders: ["Pedidos", "Solicitações recebidas pelo site"],
  agenda: ["Agenda", "Encomendas por data e datas indisponíveis"],
  prod: ["Produtos", "Catálogo, preços e disponibilidade"],
  xmas: ["Campanha de Natal", "Destaques da vitrine de Natal"],
  studio: ["Mundo Doce Studio", "Stories em lote: fotos, tema e download"],
  cat: ["Categorias", "Organização do cardápio"],
  gal: ["Galeria", "Fotos do site"],
  biz: ["Empresa", "Contato e texto institucional"],
  cfg: ["Configurações", "ImgBB e acesso ao painel"]
};

$("#menu").onclick = e => {
  const b = e.target.closest("button");
  if (b) { go(b.dataset.v); $("#side").classList.remove("open"); }
};
$("#toggleSide").onclick = () => $("#side").classList.toggle("open");
$("#refresh").onclick = async () => {
  $("#refresh").disabled = true;
  await reload();
  go(view);
  $("#refresh").disabled = false;
  toast("Dados atualizados");
};

function go(v) {
  if (!titles[v]) v = "dash";
  closeModal();
  view = v;
  $("#title").textContent = titles[v][0];
  $("#subtitle").textContent = titles[v][1];
  document.querySelectorAll("#menu button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
  const mount = { dash, orders, agenda: agendaView, prod, xmas, studio: () => mountStudio($("#view")), cat, gal, biz, cfg };
  mount[v]();
}

const catNames = () => [...new Set([...C.map(c => c.name), ...P.map(p => p.category).filter(Boolean)])];
const openOrders = () => O.filter(o => !["concluido", "cancelado"].includes(statusOf(o)));
const setupPanel = (msg) => `<div class="panel"><h3>Configuração necessária</h3>
  <p class="muted" style="margin:6px 0 10px">${esc(msg)} Publique as regras do arquivo <code>firestore.rules</code> no Console do Firebase (Firestore → Regras → Publicar) e clique em Atualizar.</p>
  <button class="btn alt sm" onclick="location.reload()">Recarregar painel</button></div>`;

// ---------- dashboard ----------
function dash() {
  const today = todayISO();
  const week = isoOf(addDays(new Date(), 7));
  const novos = O.filter(o => statusOf(o) === "recebido");
  const andamento = O.filter(o => ["confirmado", "producao"].includes(statusOf(o)));
  const proximas = O.filter(o => o.date && o.date >= today && statusOf(o) !== "cancelado")
    .sort((a, b) => a.date.localeCompare(b.date));
  const semana = proximas.filter(o => o.date <= week);
  const resumo = STATUS_ORDER.reduce((acc, s) => (acc[s] = O.filter(o => statusOf(o) === s).length, acc), {});
  const recentes = [...O].slice(0, 5);
  const semPreco = P.filter(p => !(p.price > 0));
  const inativos = P.filter(p => p.active === false);
  const byDay = {};
  proximas.forEach(o => (byDay[o.date] = (byDay[o.date] || 0) + 1));

  $("#view").innerHTML = `
    <div class="stats">
      <div class="stat new"><b>${novos.length}</b><span>Pedidos aguardando</span></div>
      <div class="stat soon"><b>${andamento.length}</b><span>Confirmados / em produção</span></div>
      <div class="stat"><b>${semana.length}</b><span>Encomendas nos próximos 7 dias</span></div>
      <div class="stat done"><b>${resumo.concluido}</b><span>Pedidos concluídos</span></div>
    </div>

    ${ordersError ? setupPanel(ordersError) : ""}

    <div class="panel">
      <div class="panel-head">
        <div><h3>Próximas encomendas</h3><p>Pedidos com data marcada, do mais próximo ao mais distante.</p></div>
        <button class="btn ghost sm" data-goto="orders">Ver todos</button>
      </div>
      ${proximas.length ? `<table class="table"><thead><tr><th>Data</th><th>Cliente</th><th>Pedido</th><th>Status</th></tr></thead><tbody>
        ${proximas.slice(0, 6).map(o => `<tr data-open="${esc(o.id)}">
          <td class="num strong">${orderDate(o)}</td>
          <td>${esc(o.name || "—")}<br><small class="row-note">${esc(o.phone || "")}</small></td>
          <td class="num">${esc(o.code || "")}</td>
          <td><span class="badge s-${statusOf(o)}">${STATUS[statusOf(o)]}</span></td>
        </tr>`).join("")}
      </tbody></table>` : `<div class="empty-state"><b>Nenhuma encomenda agendada</b>Os pedidos enviados pelo site aparecem aqui com a data escolhida.</div>`}
    </div>

    <div class="agenda-layout">
      <div class="panel">
        <div class="panel-head"><div><h3>Pedidos recentes</h3><p>Últimas solicitações recebidas.</p></div></div>
        ${recentes.length ? `<table class="table"><thead><tr><th>Pedido</th><th>Cliente</th><th>Recebido em</th><th>Itens</th><th>Status</th></tr></thead><tbody>
          ${recentes.map(o => `<tr data-open="${esc(o.id)}">
            <td class="num strong">${esc(o.code || "—")}</td>
            <td>${esc(o.name || "—")}</td>
            <td class="num">${fmtStamp(o)}</td>
            <td class="num">${o.count ?? (o.items || []).reduce((s, i) => s + (i.qty || 0), 0)}</td>
            <td><span class="badge s-${statusOf(o)}">${STATUS[statusOf(o)]}</span></td>
          </tr>`).join("")}
        </tbody></table>` : `<div class="empty-state"><b>Nenhum pedido ainda</b>Quando um cliente enviar a encomenda pelo site, ela aparece aqui.</div>`}
      </div>

      <div class="panel">
        <div class="panel-head"><div><h3>Agenda dos próximos dias</h3></div></div>
        ${proximas.length ? ["0", "1", "2", "3", "4", "5", "6"].map(n => {
          const d = addDays(new Date(), Number(n));
          const iso = isoOf(d);
          const count = byDay[iso] || 0;
          return `<div class="line">
            <div class="grow"><b>${weekdayShort(d)} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}</b>
            <small>${count ? count + (count === 1 ? " encomenda" : " encomendas") : "sem encomendas"}</small></div>
            ${count ? `<span class="badge s-confirmado">${count}</span>` : ""}
          </div>`;
        }).join("") : `<p class="muted">Nenhuma data marcada por enquanto.</p>`}
        <div class="actions"><button class="btn ghost sm" data-goto="agenda">Abrir agenda</button></div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head"><div><h3>Resumo por status</h3></div></div>
      <div class="stats" style="margin:0">
        ${STATUS_ORDER.map(s => `<div class="stat"><b style="font-size:1.4rem">${resumo[s]}</b><span>${STATUS[s]}</span></div>`).join("")}
      </div>
    </div>

    ${(semPreco.length || inativos.length || !P.length) ? `<div class="panel">
      <h3>Pontos de atenção</h3>
      <ul class="list" style="margin-top:10px">
        ${!P.length ? `<li class="line"><div class="grow"><b>Catálogo vazio</b><small>Importe o catálogo inicial em Produtos.</small></div></li>` : ""}
        ${semPreco.length ? `<li class="line"><div class="grow"><b>${semPreco.length} produto(s) sem preço</b><small>Aparecem como “Sob consulta” no site.</small></div></li>` : ""}
        ${inativos.length ? `<li class="line"><div class="grow"><b>${inativos.length} produto(s) desativados</b><small>Não aparecem na vitrine.</small></div></li>` : ""}
      </ul>
      <div class="actions"><button class="btn ghost sm" data-goto="prod">Abrir produtos</button></div>
    </div>` : ""}
  `;
}

// ---------- pedidos ----------
const orderFilter = { q: "", status: "todos" };

function orders() {
  $("#view").innerHTML = `
    ${ordersError ? setupPanel(ordersError) : ""}
    <div class="toolbar">
      <div class="search">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input id="oq" type="search" placeholder="Buscar por nome, telefone ou código" value="${esc(orderFilter.q)}">
      </div>
      <select id="ost" style="width:auto">
        <option value="todos">Todos os status</option>
        ${STATUS_ORDER.map(s => `<option value="${s}"${orderFilter.status === s ? " selected" : ""}>${STATUS[s]}</option>`).join("")}
      </select>
      <span class="muted" id="ocount"></span>
    </div>
    <div class="panel">
      <table class="table">
        <thead><tr><th>Pedido</th><th>Cliente</th><th>Data desejada</th><th>Itens</th><th>Total</th><th>Status</th></tr></thead>
        <tbody id="ordersBody"></tbody>
      </table>
      <div id="ordersEmpty"></div>
    </div>`;

  $("#oq").addEventListener("input", e => { orderFilter.q = e.target.value; renderOrdersBody(); });
  $("#ost").addEventListener("change", e => { orderFilter.status = e.target.value; renderOrdersBody(); });
  renderOrdersBody();
}

function filteredOrders() {
  const q = orderFilter.q.trim().toLowerCase();
  return O.filter(o => {
    if (orderFilter.status !== "todos" && statusOf(o) !== orderFilter.status) return false;
    if (!q) return true;
    const hay = [o.code, o.name, o.phone, ...(o.items || []).map(i => i.name)].join(" ").toLowerCase();
    return hay.includes(q);
  });
}

function renderOrdersBody() {
  const list = filteredOrders();
  const body = $("#ordersBody"), empty = $("#ordersEmpty"), count = $("#ocount");
  if (!body) return;
  count.textContent = `${list.length} de ${O.length} pedido(s)`;
  body.innerHTML = list.map(o => `<tr data-open="${esc(o.id)}">
    <td class="strong num">${esc(o.code || "—")}<br><small class="row-note">${fmtStamp(o)}</small></td>
    <td>${esc(o.name || "—")}<br><small class="row-note">${esc(o.phone || "")}</small></td>
    <td class="num">${orderDate(o)}</td>
    <td class="num">${o.count ?? (o.items || []).reduce((s, i) => s + (i.qty || 0), 0)}</td>
    <td class="num">${o.total > 0 ? money(o.total) : "A combinar"}</td>
    <td><span class="badge s-${statusOf(o)}">${STATUS[statusOf(o)]}</span></td>
  </tr>`).join("");
  empty.innerHTML = list.length ? "" : `<div class="empty-state"><b>Nenhum pedido encontrado</b>${O.length ? "Ajuste a busca ou o filtro de status." : "As solicitações enviadas pelo site aparecem aqui."}</div>`;
}

function orderModal(id) {
  const o = O.find(x => x.id === id);
  if (!o) return;
  const items = o.items || [];
  const total = o.total > 0 ? money(o.total) : "A combinar";
  const phoneDigits = String(o.phone || "").replace(/\D/g, "");
  const waPhone = phoneDigits.startsWith("55") ? phoneDigits : "55" + phoneDigits;
  openModal(`
    <div class="order-top">
      <div>
        <p class="order-code">Pedido ${esc(o.code || "")}</p>
        <h3 class="order-title">${esc(o.name || "Cliente")}</h3>
        <p class="muted">Recebido em ${fmtStamp(o)}</p>
      </div>
      <span class="badge s-${statusOf(o)}">${STATUS[statusOf(o)]}</span>
    </div>

    <dl class="kv">
      <div><dt>Data desejada</dt><dd>${o.date ? brDate(o.date) : "A combinar"}</dd></div>
      <div><dt>Entrega ou retirada</dt><dd>${esc(o.fulfillment || "A combinar")}</dd></div>
      <div><dt>WhatsApp</dt><dd>${o.phone ? `<a href="https://wa.me/${esc(waPhone)}" target="_blank" rel="noopener">${esc(o.phone)}</a>` : "—"}</dd></div>
      <div><dt>Total</dt><dd>${total}</dd></div>
    </dl>

    <div class="order-items">
      ${items.length ? items.map(i => `<div class="oi">
        <div><b>${i.qty}x ${esc(i.name)}</b>${i.option ? `<small>${esc(i.option)}</small>` : ""}</div>
        <div class="num">${i.price > 0 ? money(i.price * i.qty) : "a combinar"}</div>
      </div>`).join("") : `<div class="oi"><div><b>Itens não informados</b></div></div>`}
      <div class="order-total"><span>Total</span><span>${total}</span></div>
    </div>

    ${o.notes ? `<div class="note-box"><b>Observações do cliente</b>${esc(o.notes)}</div>` : ""}

    <div class="status-row">
      ${STATUS_ORDER.map(s => `<button data-status="${s}" class="${statusOf(o) === s ? "on" : ""}">${STATUS[s]}</button>`).join("")}
    </div>

    <div class="actions">
      ${phoneDigits ? `<a class="btn ghost" href="https://wa.me/${esc(waPhone)}" target="_blank" rel="noopener">Abrir WhatsApp</a>` : ""}
      <button class="btn" data-close>Fechar</button>
    </div>`);

  $("#modalCard").querySelectorAll("[data-status]").forEach(btn => {
    btn.onclick = async () => {
      const s = btn.dataset.status;
      if (s === statusOf(o)) return;
      btn.disabled = true;
      try {
        await updateOrder(o.id, { status: s });
        o.status = s;
        updateNavCount();
        orderModal(o.id);
        if (view === "orders") renderOrdersBody();
        if (view === "dash") dash();
        toast("Status atualizado para " + STATUS[s]);
      } catch (e) {
        toast("Não foi possível atualizar: " + e.message, true);
        btn.disabled = false;
      }
    };
  });
}

// ---------- agenda ----------
const agendaState = { mode: "month", cursor: new Date(), selected: todayISO() };

function agendaView() {
  const blocked = new Set(agenda.blocked || []);
  const cursor = agendaState.cursor;
  const isBlocked = blocked.has(agendaState.selected);
  const dayOrders = O.filter(o => o.date === agendaState.selected);

  $("#view").innerHTML = `
    ${agendaError ? setupPanel(agendaError) : ""}
    <div class="panel">
      <div class="agenda-head">
        <div class="agenda-month">${monthName(cursor)}</div>
        <div class="agenda-nav">
          <button class="chip" data-nav="-1">Anterior</button>
          <button class="chip" data-nav="0">Hoje</button>
          <button class="chip" data-nav="1">Próximo</button>
          <span style="width:8px"></span>
          <button class="chip${agendaState.mode === "month" ? " on" : ""}" data-mode="month">Mês</button>
          <button class="chip${agendaState.mode === "week" ? " on" : ""}" data-mode="week">Semana</button>
        </div>
      </div>
      ${agendaState.mode === "month" ? monthHTML(cursor, blocked) : weekHTML(cursor, blocked)}
    </div>

    <div class="panel">
      <div class="panel-head">
        <div>
          <h3>${selectedLabel(agendaState.selected)}</h3>
          <p>${dayOrders.length ? dayOrders.length + (dayOrders.length === 1 ? " encomenda nesta data" : " encomendas nesta data") : "Nenhuma encomenda nesta data"}</p>
        </div>
        <button class="btn ${isBlocked ? "alt" : "ghost"} sm" data-block="${agendaState.selected}">
          ${isBlocked ? "Liberar esta data" : "Marcar como indisponível"}
        </button>
      </div>
      ${dayOrders.length ? `<table class="table"><thead><tr><th>Pedido</th><th>Cliente</th><th>Itens</th><th>Status</th></tr></thead><tbody>
        ${dayOrders.map(o => `<tr data-open="${esc(o.id)}">
          <td class="strong num">${esc(o.code || "—")}</td>
          <td>${esc(o.name || "—")}<br><small class="row-note">${esc(o.fulfillment || "")}</small></td>
          <td class="num">${o.count ?? (o.items || []).reduce((s, i) => s + (i.qty || 0), 0)}</td>
          <td><span class="badge s-${statusOf(o)}">${STATUS[statusOf(o)]}</span></td>
        </tr>`).join("")}
      </tbody></table>` : `<div class="empty-state">Clique em outro dia para ver as encomendas.</div>`}
      ${(agenda.blocked || []).length ? `<div class="panel-head" style="margin:18px 0 6px"><div><h3>Datas indisponíveis</h3><p>O site não aceita pedidos nessas datas.</p></div></div>
        <div class="chips">${[...agenda.blocked].sort().map(d => `<button class="chip" data-block="${esc(d)}">${brDate(d)} ✕</button>`).join("")}</div>` : ""}
    </div>`;
}

function selectedLabel(iso) {
  if (!iso) return "Selecione um dia";
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return `${weekdayShort(date)}, ${pad(d)}/${pad(m)}/${y}`;
}

function monthHTML(cursor, blocked) {
  const year = cursor.getFullYear(), month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const start = addDays(first, -first.getDay());
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const counts = {};
  O.forEach(o => { if (o.date) counts[o.date] = (counts[o.date] || 0) + 1; });
  const today = todayISO();

  return `<div class="cal">
    ${["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(d => `<div class="dow">${d}</div>`).join("")}
    ${days.map(d => {
      const iso = isoOf(d);
      const out = d.getMonth() !== month;
      const count = counts[iso] || 0;
      return `<button type="button" data-day="${iso}" title="${blocked.has(iso) ? "Data indisponível" : count ? count + " encomenda(s)" : ""}" class="${out ? "out" : ""}${iso === today ? " today" : ""}${iso === agendaState.selected ? " sel" : ""}${blocked.has(iso) ? " blocked" : ""}${count > 1 ? " busy" : ""}">
        <span class="daynum">${d.getDate()}</span>
        ${blocked.has(iso) ? `<span class="block-tag">indisp.</span>` : count ? `<span class="count"><span class="dot"></span>${count}</span>` : ""}
      </button>`;
    }).join("")}
  </div>`;
}

function weekHTML(cursor, blocked) {
  const start = addDays(cursor, -cursor.getDay());
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const today = todayISO();
  return `<div class="week">
    ${days.map(d => {
      const iso = isoOf(d);
      const list = O.filter(o => o.date === iso);
      return `<div class="wd${iso === today ? " today" : ""}">
        <b>${weekdayShort(d)} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}</b>
        <small>${blocked.has(iso) ? "indisponível" : list.length ? list.length + " pedido(s)" : "livre"}</small>
        ${list.slice(0, 3).map(o => `<span class="pill" title="${esc(o.name || "")}">${esc(o.name || o.code || "pedido")}</span>`).join("")}
        ${list.length > 3 ? `<small>+${list.length - 3}</small>` : ""}
        <button class="chip" data-day="${iso}" style="margin-top:auto;padding:4px 8px;font-size:.7rem">Ver dia</button>
      </div>`;
    }).join("")}
  </div>`;
}

// ---------- produtos ----------
function prod() {
  $("#view").innerHTML = `
    <div class="toolbar">
      <span class="muted">${P.length} produto(s) · ${P.filter(p => p.active !== false).length} ativo(s) · ${P.filter(p => p.christmas).length} em destaque de Natal</span>
      <span class="grow"></span>
      <button class="btn alt" id="newBulk">Cadastrar por fotos</button>
      <button class="btn" id="new">+ Novo produto</button>
    </div>
    ${!P.length ? `<div class="panel"><h3>Catálogo vazio no Firestore</h3>
      <p class="muted" style="margin:6px 0 12px">Importe os 8 produtos iniciais com as fotos enviadas (preços em “sob consulta”) e depois ajuste preços e descrições.</p>
      <button class="btn" id="seed">Importar catálogo inicial</button></div>` : ""}
    <div class="panel">
      ${P.map(p => `<div class="line" data-id="${p.id}">
        <img src="${esc(imgSrc(p.image, B))}" alt="">
        <div class="grow">
          <b>${esc(p.name)}</b>
          <small>${esc(p.category || "Sem categoria")} · ${p.price > 0 ? money(p.price) : "Sob consulta"}${Array.isArray(p.options) && p.options.length ? ` · ${p.options.length} tamanho(s)` : ""}</small>
        </div>
        ${p.christmas ? `<span class="badge xmas">Natal</span>` : ""}
        <span class="badge${p.active === false ? " off" : ""}">${p.active === false ? "Inativo" : "Ativo"}</span>
        <label class="switch" title="Ativar/desativar na vitrine"><input type="checkbox" data-a="tg" ${p.active !== false ? "checked" : ""} aria-label="Produto ativo"><i></i></label>
        <div class="acts">
          <button class="btn alt sm" data-a="ed">Editar</button>
          <button class="btn danger sm" data-a="del">Excluir</button>
        </div>
      </div>`).join("") || '<div class="empty-state">Nenhum produto cadastrado.</div>'}
    </div>`;
  $("#new").onclick = () => prodForm();
  $("#newBulk").onclick = () => bulkForm();
  $("#seed")?.addEventListener("click", seed);
}

async function seed() {
  const b = $("#seed");
  b.disabled = true; b.textContent = "Importando…";
  try {
    if (!C.length) for (const [i, n] of DEFAULT_CATEGORIES.entries()) await create("categories", { name: n, order: i });
    for (const [i, p] of SEED_PRODUCTS.entries()) await create("products", { ...p, active: true, order: i });
    if (!G.length) for (const [i, g] of SEED_GALLERY.entries()) await create("gallery", { ...g, order: i });
    await reload(); toast("Catálogo inicial importado!"); go("prod");
  } catch (e) {
    toast("Falha ao importar: " + e.message, true);
    b.disabled = false; b.textContent = "Importar catálogo inicial";
  }
}

async function act(fn, ok) {
  try { await fn(); await reload(); toast(ok); }
  catch (e) { toast("Erro: " + e.message, true); }
}

function openModal(html) { $("#modalCard").innerHTML = html; $("#modal").hidden = false; }
const closeModal = () => { $("#modal").hidden = true; $("#modalCard").innerHTML = ""; $("#modalCard").classList.remove("wide"); };
$("#modal").addEventListener("mousedown", e => {
  if (e.target.id === "modal" || e.target.closest("[data-close]")) closeModal();
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#modal").hidden) closeModal(); });

async function uploadImg(file) {
  if (!file) throw new Error("Nenhum arquivo selecionado.");
  if (!file.type.startsWith("image/")) throw new Error("O arquivo precisa ser uma imagem.");
  if (file.size > 32 * 1024 * 1024) throw new Error("Imagem maior que 32 MB.");
  const key = getKey();
  if (!key) throw new Error("Configure a API Key do ImgBB em Configurações.");
  const fd = new FormData(); fd.append("image", file);
  let r;
  try { r = await fetch("https://api.imgbb.com/1/upload?key=" + encodeURIComponent(key), { method: "POST", body: fd }); }
  catch { throw new Error("Sem conexão com o ImgBB."); }
  const j = await r.json().catch(() => null);
  if (!r.ok || !j?.success) throw new Error(j?.error?.message || "Falha no upload (" + r.status + "). Verifique a API Key.");
  return j.data.display_url || j.data.url;
}

const parseOptions = text => String(text || "").split("\n").map(l => l.trim()).filter(Boolean).map(line => {
  const [label, price] = line.split("|").map(s => (s || "").trim());
  return { label, price: Math.max(0, Number(String(price || "").replace(",", ".")) || 0) };
}).filter(o => o.label);

const optionsText = p => (Array.isArray(p?.options) ? p.options : [])
  .map(o => o.price > 0 ? `${o.label} | ${o.price}` : o.label).join("\n");

function prodForm(p) {
  const cats = catNames();
  let img = p?.image || "";
  openModal(`
    <div class="modal-head"><h3>${p ? "Editar" : "Novo"} produto</h3><button class="modal-close" data-close aria-label="Fechar">✕</button></div>
    <form id="pf" class="form">
      <div class="ai-fill full">
        <div class="ai-fill-head"><b>Cadastro rápido com IA</b><span class="ai-tag">Gemini</span></div>
        <div class="ai-fill-line">
          <input id="aiBrief" maxlength="300" autocomplete="off" placeholder="Ex.: naked cake de morango, 3 andares, serve 30 pessoas">
          <button type="button" class="btn alt sm" id="aiGo">Preencher</button>
        </div>
        <p class="hint" id="aiStatus">Escreva o produto (ou só o nome) e a IA preenche nome, categoria, descrição e tamanhos. Preço em branco fica “a combinar”.</p>
      </div>
      <label class="full">Nome<input name="name" required maxlength="80" value="${esc(p?.name)}"></label>
      <label>Preço base (R$) — 0 = sob consulta<input name="price" type="number" min="0" step="0.01" inputmode="decimal" value="${p?.price ?? ""}" required></label>
      <label>Categoria<input name="category" list="cl" value="${esc(p?.category)}" placeholder="Escolha ou digite"><datalist id="cl">${cats.map(c => `<option value="${esc(c)}">`).join("")}</datalist></label>
      <label class="full">Descrição<textarea name="description" maxlength="300" rows="3">${esc(p?.description)}</textarea></label>
      <label class="full">Tamanhos / opções
        <textarea name="options" rows="3" placeholder="P (15 cm) | 120&#10;M (20 cm) | 180&#10;G (25 cm) | 240">${esc(optionsText(p))}</textarea>
        <span class="hint">Um por linha, no formato <b>rótulo | preço</b>. O preço é opcional; sem preço, o valor base é usado. Deixe vazio se o produto não tiver tamanhos.</span>
      </label>
      <div class="full"><img class="preview" id="pv" alt="" ${img ? `src="${esc(imgSrc(img, B))}"` : "hidden"}></div>
      <label class="full">Foto (enviada ao ImgBB)<input type="file" id="file" accept="image/*"></label>
      <label class="full">…ou URL da imagem<input name="image" id="imgurl" placeholder="https://" value="${esc(/^http/.test(img) ? img : "")}"></label>
      <label class="full inline-check"><input type="checkbox" name="active" ${p?.active === false ? "" : "checked"}> Produto disponível na vitrine</label>
      <label class="full inline-check"><input type="checkbox" name="christmas" ${p?.christmas ? "checked" : ""}> Destacar na campanha de Natal</label>
      <p class="err full" id="perr" hidden></p>
      <div class="actions">
        <button type="button" class="btn ghost" data-close>Cancelar</button>
        <button class="btn" id="save">Salvar produto</button>
      </div>
    </form>`);

  const pv = $("#pv"), perr = $("#perr");
  const aiBrief = $("#aiBrief"), aiGo = $("#aiGo"), aiStatus = $("#aiStatus");
  $("#modalCard").querySelectorAll("[data-close]").forEach(b => b.onclick = closeModal);

  const setAI = (msg, bad) => {
    aiStatus.textContent = msg;
    aiStatus.className = "hint" + (bad ? " bad" : "");
  };

  const fillWithAI = async () => {
    const form = $("#pf");
    const brief = aiBrief.value.trim() || form.querySelector('[name="name"]').value.trim();
    if (!brief) {
      setAI("Digite o nome ou uma descrição do produto para a IA preencher.", true);
      aiBrief.focus();
      return;
    }
    aiGo.disabled = true;
    aiGo.textContent = "Consultando…";
    setAI("A IA está montando o cadastro…", false);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 60000);
    try {
      const r = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: "product", brief, categories: cats }),
        signal: ctrl.signal
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j?.product) throw new Error(j?.error || `A IA respondeu ${r.status}.`);
      const sug = j.product;
      if (sug.name) form.querySelector('[name="name"]').value = sug.name;
      if (sug.category) form.querySelector('[name="category"]').value = sug.category;
      if (sug.description) form.querySelector('[name="description"]').value = sug.description;
      form.querySelector('[name="price"]').value = sug.price > 0 ? sug.price : 0;
      form.querySelector('[name="options"]').value = (sug.options || [])
        .map(o => o.price > 0 ? `${o.label} | ${o.price}` : o.label).join("\n");
      setAI(sug.price > 0
        ? `Pronto! Confira o preço sugerido (${money(sug.price)}) antes de salvar.`
        : "Pronto! Sem preço informado, o produto fica “a combinar” — digite o valor se quiser.", false);
      form.querySelector('[name="price"]').focus();
    } catch (e) {
      const msg = e?.name === "AbortError"
        ? "A IA demorou mais de 60 segundos. Tente de novo."
        : (e?.message || "Não foi possível falar com a IA.");
      setAI(msg, true);
    } finally {
      clearTimeout(timer);
      aiGo.disabled = false;
      aiGo.textContent = "Preencher";
    }
  };

  aiGo.onclick = fillWithAI;
  aiBrief.addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); fillWithAI(); }
  });
  $("#file").onchange = e => { const f = e.target.files[0]; if (f) { pv.src = URL.createObjectURL(f); pv.hidden = false; } };
  $("#imgurl").oninput = e => { if (e.target.value && !$("#file").files[0]) { pv.src = e.target.value; pv.hidden = false; } };

  $("#pf").onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), btn = $("#save");
    perr.hidden = true;
    btn.disabled = true;
    btn.textContent = "Salvando…";
    try {
      const file = $("#file").files[0];
      if (file) { btn.textContent = "Enviando foto…"; img = await uploadImg(file); }
      else if (f.get("image")) img = f.get("image").trim();
      if (!img) throw new Error("Adicione uma foto (upload ou URL).");
      const data = {
        name: f.get("name").trim(),
        price: Math.max(0, Number(f.get("price")) || 0),
        category: f.get("category").trim(),
        description: f.get("description").trim(),
        options: parseOptions(f.get("options")),
        image: img,
        active: f.get("active") === "on",
        christmas: f.get("christmas") === "on"
      };
      if (p) await update("products", p.id, data);
      else await create("products", { ...data, order: P.length });
      const cn = data.category;
      if (cn && !C.some(c => c.name === cn)) await create("categories", { name: cn, order: C.length });
      await reload();
      closeModal();
      toast("Produto salvo!");
      go("prod");
    } catch (ex) {
      perr.textContent = ex.message;
      perr.hidden = false;
      btn.disabled = false;
      btn.textContent = "Salvar produto";
    }
  };
}

// ---------- cadastro em lote por fotos ----------
const BULK_MAX = 60;          // fotos por vez
const BULK_PARALLEL = 3;      // chamadas simultâneas ao Gemini
const BULK_AI_TIMEOUT = 60000;

/** Lê o arquivo como imagem decodificável no navegador. */
const readImage = file => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Formato de imagem não suportado (use JPG, PNG ou WebP).")); };
  img.src = url;
});

/** Reduz a foto antes de mandar para a IA: menos tráfego, resposta mais rápida. */
async function imageDataForAI(file) {
  const img = await readImage(file);
  const w0 = img.naturalWidth || img.width;
  const h0 = img.naturalHeight || img.height;
  const scale = Math.min(1, 768 / Math.max(w0, h0));
  const w = Math.max(1, Math.round(w0 * scale));
  const h = Math.max(1, Math.round(h0 * scale));
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return c.toDataURL("image/jpeg", 0.78);
}

function bulkState(item) {
  if (item.status === "analyzing") return "Analisando a foto…";
  if (item.status === "saving") return "Salvando…";
  if (item.status === "saved") return "Salvo ✔";
  if (item.status === "error") return item.error || "Falhou.";
  if (item.status === "pending") return "Na fila…";
  if (!String(item.name).trim()) return "Não identifiquei — escreva o nome e a descrição";
  return "Confira e ponha o preço";
}

function bulkForm() {
  const cats = catNames();
  const items = [];
  let running = 0;
  let saving = false;

  openModal(`
    <div class="modal-head"><div><h3>Cadastrar produtos por fotos</h3><p class="muted">A IA lê cada foto e preenche nome, categoria e descrição. Você confere e digita os preços.</p></div><button class="modal-close" data-close aria-label="Fechar">✕</button></div>
    <div class="bk-drop" id="bkDrop">
      <input type="file" id="bkFile" accept="image/*" multiple hidden>
      <b>Mande as fotos dos produtos</b>
      <span>Arraste várias aqui ou escolha na galeria (até ${BULK_MAX} de uma vez). A IA sugere o nome, a categoria e a descrição; o preço fica em branco para você preencher — sem preço, o produto fica “a combinar”.</span>
      <button type="button" class="btn alt sm" id="bkPick">Selecionar fotos</button>
    </div>
    <p class="hint" id="bkProg">Nenhuma foto selecionada.</p>
    <div class="bk-list" id="bkList"></div>
    <datalist id="bkCats">${cats.map(c => `<option value="${esc(c)}">`).join("")}</datalist>
    <p class="err" id="bkErr" hidden></p>
    <div class="actions">
      <button type="button" class="btn ghost" data-close>Fechar</button>
      <button type="button" class="btn" id="bkSave" disabled>Salvar produtos</button>
    </div>`);

  $("#modalCard").classList.add("wide");
  const list = $("#bkList");
  const prog = $("#bkProg");
  const saveBtn = $("#bkSave");
  const errBox = $("#bkErr");
  const drop = $("#bkDrop");
  const fileInput = $("#bkFile");

  const readyCount = () => items.filter(i => i.status === "ready").length;
  const doneCount = () => items.filter(i => ["ready", "error"].includes(i.status)).length;

  const updateProgress = () => {
    if (!items.length) { prog.textContent = "Nenhuma foto selecionada."; saveBtn.disabled = true; return; }
    prog.textContent = `${items.length} foto(s) · ${doneCount()} analisada(s) · ${readyCount()} pronta(s) para conferir`;
    saveBtn.disabled = saving || readyCount() === 0 || running > 0;
    saveBtn.textContent = saving ? "Salvando…" : `Salvar produtos${readyCount() ? ` (${readyCount()})` : ""}`;
  };

  const updateRow = item => {
    const el = item.el;
    if (!el || !el.isConnected) return;
    el.classList.toggle("busy", item.status === "analyzing" || item.status === "saving");
    el.classList.toggle("bad", item.status === "error");
    el.classList.toggle("done", item.status === "saved");
    const state = el.querySelector(".bk-state");
    if (state) state.textContent = bulkState(item);
    const retry = el.querySelector("[data-retry]");
    if (retry) retry.disabled = item.status === "analyzing" || item.status === "saving" || item.status === "saved";
    el.querySelectorAll("[data-f]").forEach(inp => {
      inp.disabled = item.status === "analyzing" || item.status === "saving" || item.status === "saved";
      if (document.activeElement !== inp) inp.value = item[inp.dataset.f] ?? "";
    });
  };

  const analyze = async item => {
    item.status = "analyzing";
    item.error = "";
    updateRow(item);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), BULK_AI_TIMEOUT);
    try {
      const image = await imageDataForAI(item.file);
      const r = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: "product", image, categories: cats, model: localStorage.getItem("md_ai_model") || undefined }),
        signal: ctrl.signal
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j?.product) throw new Error(j?.error || `A IA respondeu ${r.status}.`);
      if (j.model) try { localStorage.setItem("md_ai_model", j.model); } catch {}
      item.name = j.product.name || "";
      item.category = j.product.category || "";
      item.description = j.product.description || "";
      item.price = "";
      item.status = "ready";
    } catch (e) {
      item.status = "error";
      item.error = e?.name === "AbortError"
        ? "A IA demorou demais. Tente de novo."
        : (e?.message || "Não foi possível falar com a IA.");
    } finally {
      clearTimeout(timer);
      updateRow(item);
      updateProgress();
    }
  };

  const pump = () => {
    while (running < BULK_PARALLEL) {
      const next = items.find(i => i.status === "pending");
      if (!next) break;
      running++;
      analyze(next).finally(() => { running--; pump(); });
    }
    updateProgress();
  };

  const addFiles = files => {
    const imgs = [...files].filter(f => f.type.startsWith("image/"));
    if (!imgs.length) { toast("Selecione imagens (JPG, PNG ou WebP).", true); return; }
    const room = BULK_MAX - items.length;
    if (room <= 0) { toast(`Máximo de ${BULK_MAX} fotos por vez. Salve as atuais e mande o restante.`, true); return; }
    if (imgs.length > room) toast(`Só cabem mais ${room} foto(s) nesta leva; as outras ficaram de fora.`, true);
    errBox.hidden = true;
    imgs.slice(0, room).forEach(file => {
      const item = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        url: URL.createObjectURL(file),
        status: "pending",
        name: "", category: "", description: "", price: "", error: ""
      };
      items.push(item);
      const el = document.createElement("div");
      el.className = "bk-row";
      el.dataset.id = item.id;
      el.innerHTML = `
        <img class="bk-thumb" alt="" src="${esc(item.url)}">
        <div class="bk-fields">
          <div class="bk-line">
            <input data-f="name" maxlength="80" placeholder="Nome do produto">
            <input data-f="category" maxlength="40" list="bkCats" placeholder="Categoria">
          </div>
          <textarea data-f="description" maxlength="300" rows="2" placeholder="Descrição"></textarea>
          <div class="bk-line bk-foot">
            <label class="bk-price">Preço (R$) — vazio = a combinar<input data-f="price" type="number" min="0" step="0.01" inputmode="decimal" placeholder="a combinar"></label>
            <span class="bk-state">Na fila…</span>
            <button type="button" class="btn alt sm" data-retry>Analisar de novo</button>
          </div>
        </div>`;
      el.querySelectorAll("[data-f]").forEach(inp => {
        inp.oninput = () => { item[inp.dataset.f] = inp.value; };
      });
      el.querySelector("[data-retry]").onclick = () => {
        if (saving || item.status === "analyzing") return;
        item.status = "pending";
        updateRow(item);
        pump();
      };
      item.el = el;
      list.appendChild(el);
    });
    drop.classList.add("has");
    pump();
  };

  fileInput.onchange = e => { addFiles(e.target.files || []); fileInput.value = ""; };
  $("#bkPick").onclick = () => fileInput.click();
  drop.addEventListener("click", e => { if (!e.target.closest("button")) fileInput.click(); });
  ["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", e => addFiles(e.dataTransfer?.files || []));
  $("#modalCard").querySelectorAll("[data-close]").forEach(b => b.onclick = closeModal);

  saveBtn.onclick = async () => {
    if (saving) return;
    const ready = items.filter(i => i.status === "ready");
    if (!ready.length) { toast("Espere a IA terminar de analisar as fotos.", true); return; }
    const semNome = ready.filter(i => !i.name.trim());
    if (semNome.length) {
      toast("Dê um nome a todos os produtos antes de salvar.", true);
      semNome[0].el?.querySelector('[data-f="name"]')?.focus();
      return;
    }
    saving = true;
    errBox.hidden = true;
    updateProgress();
    let ok = 0;
    const falhas = [];
    const novasCats = new Set();
    for (const [n, item] of ready.entries()) {
      saveBtn.textContent = `Salvando ${n + 1} de ${ready.length}…`;
      item.status = "saving";
      updateRow(item);
      try {
        const image = await uploadImg(item.file);
        const category = item.category.trim();
        await create("products", {
          name: item.name.trim(),
          price: Math.max(0, Number(String(item.price).replace(",", ".")) || 0),
          category,
          description: item.description.trim(),
          options: [],
          image,
          active: true,
          christmas: false,
          order: P.length + ok
        });
        if (category && !C.some(c => c.name === category) && !novasCats.has(category)) {
          await create("categories", { name: category, order: C.length + novasCats.size });
          novasCats.add(category);
        }
        item.status = "saved";
        ok++;
      } catch (e) {
        item.status = "error";
        item.error = e?.message || "Falha ao salvar.";
        falhas.push(item);
      }
      updateRow(item);
    }
    saving = false;
    await reload();
    updateProgress();
    if (ok) toast(`${ok} produto(s) cadastrado(s)!`);
    if (falhas.length) {
      errBox.textContent = `${falhas.length} produto(s) não foram salvos. Corrija e clique em “Analisar de novo” ou salve um por um.`;
      errBox.hidden = false;
      toast(`${falhas.length} produto(s) falharam — veja a lista.`, true);
    }
    if (!falhas.length) { closeModal(); go("prod"); }
  };

  updateProgress();
}

// ---------- campanha de natal ----------
function xmas() {
  const marked = P.filter(p => p.christmas);
  $("#view").innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <div><h3>Destaques de Natal</h3><p>Produtos marcados aqui aparecem na seção “Destaques da vitrine” do site.</p></div>
        <span class="badge xmas">${marked.length} em destaque</span>
      </div>
      <p class="hint">Se nenhum produto estiver marcado, o site mostra automaticamente os três primeiros produtos com foto — a vitrine nunca fica vazia. O catálogo normal não é alterado.</p>
      <div class="list" style="margin-top:14px">
        ${P.map(p => `<div class="line" data-id="${p.id}">
          <img src="${esc(imgSrc(p.image, B))}" alt="">
          <div class="grow"><b>${esc(p.name)}</b><small>${esc(p.category || "Sem categoria")} · ${p.price > 0 ? money(p.price) : "Sob consulta"}</small></div>
          <span class="badge${p.christmas ? " xmas" : " off"}">${p.christmas ? "Em destaque" : "Fora"}</span>
          <label class="switch" title="Destacar no Natal"><input type="checkbox" data-a="xmas" ${p.christmas ? "checked" : ""} aria-label="Destacar ${esc(p.name)} no Natal"><i></i></label>
        </div>`).join("") || '<div class="empty-state">Cadastre produtos para escolher os destaques.</div>'}
      </div>
    </div>`;
}

// ---------- categorias ----------
function cat() {
  $("#view").innerHTML = `
    <div class="panel">
      <h3>Nova categoria</h3>
      <form id="cf" style="display:flex;gap:10px;margin-top:10px;flex-wrap:wrap">
        <input name="n" required maxlength="40" placeholder="Ex.: Doces, Tortas…" style="flex:1;min-width:180px">
        <button class="btn">Adicionar</button>
      </form>
    </div>
    <div class="panel">
      ${C.map(c => `<div class="line" data-id="${c.id}">
        <div class="grow"><b>${esc(c.name)}</b><small>${P.filter(p => p.category === c.name).length} produto(s)</small></div>
        <div class="acts"><button class="btn alt sm" data-a="renc">Renomear</button><button class="btn danger sm" data-a="delc">Excluir</button></div>
      </div>`).join("") || '<div class="empty-state">Nenhuma categoria cadastrada.</div>'}
    </div>`;
  $("#cf").onsubmit = async e => {
    e.preventDefault();
    const n = new FormData(e.target).get("n").trim();
    if (C.some(c => c.name.toLowerCase() === n.toLowerCase())) return toast("Categoria já existe", true);
    await act(() => create("categories", { name: n, order: C.length }), "Categoria criada");
    cat();
  };
}

// ---------- galeria ----------
function gal() {
  $("#view").innerHTML = `
    <div class="panel">
      <h3>Adicionar fotos</h3>
      <label style="margin-top:10px">Selecione uma ou mais imagens (upload ImgBB)<input type="file" id="gf" accept="image/*" multiple></label>
      <p class="muted" id="gs" style="margin-top:8px"></p>
    </div>
    <div class="panel">
      <div class="panel-head"><div><h3>Fotos (${G.length})</h3><p>Aparecem na galeria do site.</p></div></div>
      <div class="gal">${G.map(g => `<figure data-id="${g.id}">
        <img src="${esc(imgSrc(g.url, B))}" alt="" loading="lazy">
        <button data-a="delg" aria-label="Remover foto">✕</button>
      </figure>`).join("") || '<div class="empty-state">Galeria vazia.</div>'}</div>
    </div>`;
  $("#gf").onchange = async e => {
    const files = [...e.target.files];
    let ok = 0;
    for (const [i, f] of files.entries()) {
      $("#gs").textContent = `Enviando ${i + 1} de ${files.length}…`;
      try { const url = await uploadImg(f); await create("gallery", { url, caption: "", order: G.length + ok }); ok++; }
      catch (ex) { toast(`${f.name}: ${ex.message}`, true); }
    }
    await reload();
    toast(`${ok} foto(s) adicionada(s)`);
    gal();
  };
}

// ---------- empresa ----------
async function biz() {
  const b = await getBusiness();
  $("#view").innerHTML = `
    <div class="panel">
      <form id="bf" class="form">
        <label>Nome<input name="name" value="${esc(b.name)}" required></label>
        <label>WhatsApp (com DDI, só números)<input name="whatsapp" inputmode="numeric" value="${esc(b.whatsapp)}" required></label>
        <label>WhatsApp (como exibir)<input name="whatsappLabel" value="${esc(b.whatsappLabel)}"></label>
        <label>Instagram (sem @)<input name="instagram" value="${esc(b.instagram)}"></label>
        <label class="full">Link do Instagram<input name="instagramUrl" value="${esc(b.instagramUrl)}"></label>
        <label class="full">Texto “Sobre”<textarea name="about" maxlength="500">${esc(b.about)}</textarea></label>
        <div class="actions"><button class="btn">Salvar informações</button></div>
      </form>
    </div>`;
  $("#bf").onsubmit = async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    d.whatsapp = d.whatsapp.replace(/\D/g, "");
    await act(() => setSetting("business", d), "Informações salvas");
  };
}

// ---------- configurações ----------
async function cfg() {
  const cred = (await getSetting("admin").catch(() => null)) || {};
  $("#view").innerHTML = `
    <div class="panel">
      <h3>ImgBB — API Key</h3>
      <form id="kf" class="form">
        <label class="full">API Key<input name="k" value="${esc(getKey())}" required></label>
        <p class="form-note">Salva neste navegador. Obtenha em api.imgbb.com.</p>
        <div class="actions"><button type="button" class="btn ghost" id="kt">Testar chave</button><button class="btn">Salvar chave</button></div>
      </form>
    </div>
    <div class="panel">
      <h3>Acesso ao painel</h3>
      <form id="af" class="form">
        <label>Usuário<input name="u" value="${esc(cred.user || "admin")}" required></label>
        <label>Nova senha<input name="p" type="password" minlength="6" placeholder="mín. 6 caracteres" required autocomplete="new-password"></label>
        <p class="form-note">A alteração vale para o próximo acesso. Guarde a senha em local seguro.</p>
        <div class="actions"><button class="btn">Alterar acesso</button></div>
      </form>
    </div>`;

  $("#kf").onsubmit = e => {
    e.preventDefault();
    localStorage.setItem(KEYSTORE, new FormData(e.target).get("k").trim());
    toast("Chave salva");
  };
  $("#kt").onclick = async () => {
    const k = $("#kf").k.value.trim();
    localStorage.setItem(KEYSTORE, k);
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#20453A";
    ctx.fillRect(0, 0, 1, 1);
    try {
      await uploadImg(await new Promise(r => c.toBlob(b => r(new File([b], "t.png", { type: "image/png" })))));
      toast("Chave válida ✔");
    } catch (ex) { toast(ex.message, true); }
  };
  $("#af").onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    await act(async () => setSetting("admin", { user: f.get("u").trim(), hash: await sha(f.get("p")) }), "Acesso atualizado");
    e.target.p.value = "";
  };
}

// ---------- eventos globais da área de conteúdo ----------
$("#view").addEventListener("click", async e => {
  const goto = e.target.closest("[data-goto]");
  if (goto) { go(goto.dataset.goto); return; }

  const open = e.target.closest("[data-open]");
  if (open) { orderModal(open.dataset.open); return; }

  const nav = e.target.closest("[data-nav]");
  if (nav) {
    const step = Number(nav.dataset.nav);
    if (step === 0) agendaState.cursor = new Date();
    else agendaState.cursor = addDays(agendaState.cursor, agendaState.mode === "month" ? 30 * step : 7 * step);
    if (step !== 0 && agendaState.mode === "month") agendaState.cursor = new Date(agendaState.cursor.getFullYear(), agendaState.cursor.getMonth(), 1);
    agendaView();
    return;
  }

  const mode = e.target.closest("[data-mode]");
  if (mode) { agendaState.mode = mode.dataset.mode; agendaView(); return; }

  const day = e.target.closest("[data-day]");
  if (day) {
    agendaState.selected = day.dataset.day;
    const [y, m] = day.dataset.day.split("-").map(Number);
    if (agendaState.mode === "month") agendaState.cursor = new Date(y, m - 1, 1);
    agendaView();
    return;
  }

  const block = e.target.closest("[data-block]");
  if (block) {
    if (agendaError) return toast("Não foi possível carregar a agenda. Publique as regras do Firestore.", true);
    const iso = block.dataset.block;
    const set = new Set(agenda.blocked || []);
    const hasOrders = O.some(o => o.date === iso && statusOf(o) !== "cancelado");
    if (!set.has(iso) && hasOrders && !confirm("Esta data tem encomendas. Marcar como indisponível mesmo assim?")) return;
    if (set.has(iso)) set.delete(iso); else set.add(iso);
    try {
      await setAgenda({ blocked: [...set] });
      agenda = { ...agenda, blocked: [...set] };
      toast(set.has(iso) ? "Data marcada como indisponível" : "Data liberada");
      agendaView();
    } catch (err) {
      toast("Não foi possível salvar a agenda: " + err.message, true);
    }
    return;
  }

  const btn = e.target.closest("[data-a]");
  if (!btn) return;
  const id = e.target.closest("[data-id]")?.dataset.id;
  const a = btn.dataset.a;

  if (a === "ed") prodForm(P.find(p => p.id === id));
  if (a === "del" && confirm("Excluir este produto definitivamente?")) { await act(() => remove("products", id), "Produto excluído"); prod(); }
  if (a === "delg" && confirm("Remover esta foto da galeria?")) { await act(() => remove("gallery", id), "Foto removida"); gal(); }
  if (a === "delc" && confirm("Excluir esta categoria? (os produtos mantêm o nome da categoria)")) { await act(() => remove("categories", id), "Categoria excluída"); cat(); }
  if (a === "renc") {
    const c = C.find(x => x.id === id);
    const n = prompt("Novo nome da categoria:", c.name)?.trim();
    if (n && n !== c.name) {
      await act(async () => {
        await update("categories", id, { name: n });
        for (const p of P.filter(p => p.category === c.name)) await update("products", p.id, { category: n });
      }, "Categoria renomeada");
      cat();
    }
  }
});

$("#view").addEventListener("change", async e => {
  const a = e.target.dataset.a;
  if (a !== "tg" && a !== "xmas") return;
  const id = e.target.closest("[data-id]")?.dataset.id;
  if (!id) return;
  const product = P.find(p => p.id === id);
  if (!product) return;
  const field = a === "tg" ? "active" : "christmas";
  const checked = e.target.checked;
  try {
    await update("products", id, { [field]: checked });
    product[field] = checked;
    if (a === "xmas") {
      toast(checked ? `${product.name} em destaque de Natal` : `${product.name} fora dos destaques`);
      xmas();
    } else {
      toast(checked ? "Produto disponível na vitrine" : "Produto marcado como indisponível");
      prod();
    }
  } catch (err) {
    e.target.checked = !checked;
    toast("Erro ao salvar: " + err.message, true);
  }
});
