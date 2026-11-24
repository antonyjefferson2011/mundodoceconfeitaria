// Lógica pura do carrinho e da mensagem de WhatsApp (sem DOM, testável em Node)
export const brl = v => "R$ " + (Number(v) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// Normaliza espaços (toLocaleString pode usar NBSP em alguns navegadores)
const clean = s => s.replace(/\u00A0/g, " ");

export const itemSubtotal = i => Math.round(i.price * i.qty * 100) / 100;
export const cartTotal = items => Math.round(items.reduce((s, i) => s + itemSubtotal(i), 0) * 100) / 100;
export const cartCount = items => items.reduce((s, i) => s + i.qty, 0);
export const hasUnpriced = items => items.some(i => !(i.price > 0));

export function addItem(items, p, qty = 1) {
  const q = Math.max(1, Math.floor(qty) || 1);
  const f = items.find(i => i.id === p.id);
  if (f) f.qty = Math.min(99, f.qty + q);
  else items.push({ id: p.id, name: p.name, price: Number(p.price) || 0, image: p.image || "", qty: Math.min(99, q) });
  return items;
}
export function setQty(items, id, qty) {
  const i = items.find(x => x.id === id);
  if (!i) return items;
  i.qty = Math.min(99, Math.max(0, Math.floor(qty) || 0));
  return items.filter(x => x.qty > 0);
}
export const removeItem = (items, id) => items.filter(i => i.id !== id);

// info: { name, notes } — ambos opcionais, vindos do formulário do pedido
export function buildMessage(items, info = {}) {
  const name = String(info.name || "").trim();
  const notes = String(info.notes || "").trim();
  const lines = items.map(i => i.price > 0
    ? `${i.qty}x ${i.name} — ${clean(brl(i.price))} un. = ${clean(brl(itemSubtotal(i)))}`
    : `${i.qty}x ${i.name} — preço a combinar`);
  const sum = cartTotal(items);
  let total = sum > 0 ? `Total: ${clean(brl(sum))}` : "Total: a combinar";
  if (sum > 0 && hasUnpriced(items)) total += " (+ itens com preço a combinar)";
  return [
    "Olá! Gostaria de fazer uma encomenda de Natal na Mundo Doce Confeitaria.",
    "",
    ...(name ? [`Nome: ${name}`, ""] : []),
    "Meu pedido:",
    "",
    ...lines,
    "",
    total,
    ...(notes ? ["", "Observações:", notes] : []),
    "",
    "Gostaria de confirmar a disponibilidade e combinar a entrega ou retirada."
  ].join("\n");
}

export function whatsappUrl(items, number = "5586999785285", info = {}) {
  if (!items.length) return null; // carrinho vazio não finaliza
  return `https://wa.me/${number}?text=${encodeURIComponent(buildMessage(items, info))}`;
}

// Conversa inicial para dúvidas e kits (sem itens)
export function enquiryUrl(number = "5586999785285", text = "Olá! Queria conversar sobre uma encomenda de Natal na Mundo Doce Confeitaria.") {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
