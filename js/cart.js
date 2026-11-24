// Lógica pura do carrinho e da mensagem de WhatsApp (sem DOM, testável em Node)
export const brl = v => "R$ " + (Number(v) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// Normaliza espaços (toLocaleString pode usar NBSP em alguns navegadores)
const clean = s => s.replace(/\u00A0/g, " ");

// Cada linha do pedido é identificada por produto + opção (tamanho), para permitir
// o mesmo bolo em tamanhos diferentes no mesmo pedido.
export const lineKey = (id, option = "") => option ? `${id}::${option}` : String(id);

export const itemSubtotal = i => Math.round(i.price * i.qty * 100) / 100;
export const cartTotal = items => Math.round(items.reduce((s, i) => s + itemSubtotal(i), 0) * 100) / 100;
export const cartCount = items => items.reduce((s, i) => s + i.qty, 0);
export const hasUnpriced = items => items.some(i => !(i.price > 0));

export function addItem(items, p, qty = 1, option = "") {
  const q = Math.max(1, Math.floor(qty) || 1);
  const key = lineKey(p.id, option);
  const f = items.find(i => (i.key || i.id) === key);
  if (f) f.qty = Math.min(99, f.qty + q);
  else items.push({
    id: p.id, key, option, name: p.name,
    price: Number(p.price) || 0, image: p.image || "", qty: Math.min(99, q)
  });
  return items;
}
export function setQty(items, key, qty) {
  const i = items.find(x => (x.key || x.id) === key);
  if (!i) return items;
  i.qty = Math.min(99, Math.max(0, Math.floor(qty) || 0));
  return items.filter(x => x.qty > 0);
}
export const removeItem = (items, key) => items.filter(i => (i.key || i.id) !== key);

// Aceita "2026-12-24" (input date) e devolve 24/12/2026
export const brDate = iso => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || "");
};

// info: { name, phone, date, fulfillment, notes } — todos opcionais
export function buildMessage(items, info = {}) {
  const name = String(info.name || "").trim();
  const phone = String(info.phone || "").trim();
  const date = String(info.date || "").trim();
  const fulfillment = String(info.fulfillment || "").trim();
  const notes = String(info.notes || "").trim();

  const lines = items.map(i => {
    const label = i.option ? `${i.name} (${i.option})` : i.name;
    return i.price > 0
      ? `${i.qty}x ${label} — ${clean(brl(i.price))} un. = ${clean(brl(itemSubtotal(i)))}`
      : `${i.qty}x ${label} — preço a combinar`;
  });

  const sum = cartTotal(items);
  let total = sum > 0 ? `Total: ${clean(brl(sum))}` : "Total: a combinar";
  if (sum > 0 && hasUnpriced(items)) total += " (+ itens com preço a combinar)";

  const details = [
    name && `Nome: ${name}`,
    phone && `Telefone: ${phone}`,
    date && `Data desejada: ${brDate(date)}`,
    fulfillment && `Entrega ou retirada: ${fulfillment}`
  ].filter(Boolean);

  return [
    "Olá! Gostaria de solicitar uma encomenda de Natal na Mundo Doce Confeitaria.",
    "",
    ...(details.length ? [...details, ""] : []),
    "Meu pedido:",
    "",
    ...lines,
    "",
    total,
    ...(notes ? ["", "Observações:", notes] : []),
    "",
    "Aguardo a confirmação da disponibilidade para a data. Obrigado(a)!"
  ].join("\n");
}

export function whatsappUrl(items, number = "5586999785285", info = {}) {
  if (!items.length) return null; // carrinho vazio não finaliza
  return `https://wa.me/${number}?text=${encodeURIComponent(buildMessage(items, info))}`;
}

// Conversa inicial para dúvidas, kits e datas
export function enquiryUrl(number = "5586999785285", text = "Olá! Queria conversar sobre uma encomenda de Natal na Mundo Doce Confeitaria.") {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

// Número de pedido legível: MD-2412-4821
export function orderCode(now = new Date()) {
  const d = String(now.getDate()).padStart(2, "0");
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const n = String(Math.floor(Math.random() * 9000) + 1000);
  return `MD-${d}${m}-${n}`;
}
