import assert from "node:assert";
import {
  addItem, setQty, removeItem, cartTotal, buildMessage, whatsappUrl, brl,
  lineKey, brDate, orderCode
} from "./js/cart.js";

let c = [];
assert.equal(whatsappUrl(c), null, "carrinho vazio não finaliza");

addItem(c, { id: "a", name: "Bolo de chocolate", price: 45.9 }, 1);
addItem(c, { id: "b", name: "Fatia Red Velvet", price: 8.5 }, 2);
addItem(c, { id: "a", name: "Bolo de chocolate", price: 45.9 }, 2);
assert.equal(c.find(i => i.id === "a").qty, 3);
assert.equal(cartTotal(c), Math.round((45.9 * 3 + 17) * 100) / 100);

c = setQty(c, "b", 1);
assert.equal(c.find(i => i.id === "b").qty, 1);
c = setQty(c, "b", 0);
assert.equal(c.length, 1, "qty 0 remove");

addItem(c, { id: "z", name: "Sob consulta", price: 0 }, 1);
const m = buildMessage(c);
console.log(m);
assert(m.includes("a combinar"));
c = removeItem(c, "z");

const u = whatsappUrl(c);
assert(u.startsWith("https://wa.me/5586999785285?text="));
const dec = decodeURIComponent(u.split("text=")[1]);
assert.equal(dec, buildMessage(c));
assert(dec.includes("Total: R$ 137,70"));

// opções (tamanhos): mesmo produto em linhas diferentes
let opt = [];
addItem(opt, { id: "cake", name: "Naked Cake", price: 120 }, 1, "P (15 cm)");
addItem(opt, { id: "cake", name: "Naked Cake", price: 180 }, 1, "M (20 cm)");
addItem(opt, { id: "cake", name: "Naked Cake", price: 120 }, 1, "P (15 cm)");
assert.equal(opt.length, 2, "tamanhos diferentes viram linhas diferentes");
assert.equal(opt.find(i => i.option === "P (15 cm)").qty, 2);
assert.equal(lineKey("cake", "M (20 cm)"), "cake::M (20 cm)");
assert.equal(lineKey("cake"), "cake");
assert.equal(cartTotal(opt), 420);

// data e contato entram na mensagem
const scheduled = buildMessage(opt, {
  name: "Ana", phone: "(86) 99999-0000", date: "2026-12-24",
  fulfillment: "Retirada", notes: "Sem nozes"
});
assert(scheduled.includes("Nome: Ana"));
assert(scheduled.includes("Telefone: (86) 99999-0000"));
assert(scheduled.includes("Data desejada: 24/12/2026"));
assert(scheduled.includes("Entrega ou retirada: Retirada"));
assert(scheduled.includes("Naked Cake (P (15 cm))"));
assert(scheduled.includes("Observações:\nSem nozes"));
assert(scheduled.includes("confirmação da disponibilidade"));

// sem data marcada o campo é omitido
const noDate = buildMessage(opt, { name: "Ana" });
assert(!noDate.includes("Data desejada"));

assert.equal(brDate("2026-12-24"), "24/12/2026");
assert.equal(brDate(""), "");
assert(/^MD-\d{4}-\d{4}$/.test(orderCode(new Date(2026, 11, 24))), "código do pedido no formato MD-DDMM-0000");

console.log("\nOK", u.length, "chars ·", opt.length, "linhas com opções");
