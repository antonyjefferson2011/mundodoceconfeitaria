import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, doc, getDoc, getDocs, addDoc, setDoc, updateDoc, deleteDoc, serverTimestamp, query, orderBy }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig, DEFAULT_BUSINESS } from "./config.js";

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// Coleções: products, categories, gallery, orders  |  Documentos: settings/business, settings/admin, settings/agenda
export const list = async (name, order = "createdAt") => {
  const s = await getDocs(query(collection(db, name), orderBy(order)));
  return s.docs.map(d => ({ id: d.id, ...d.data() }));
};
export const listSafe = async name => {            // sem orderBy (docs antigos sem o campo)
  const s = await getDocs(collection(db, name));
  return s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.createdAt?.seconds ?? 0) - (b.createdAt?.seconds ?? 0));
};
export const create = (name, data) => addDoc(collection(db, name), { ...data, createdAt: serverTimestamp() });
export const update = (name, id, data) => updateDoc(doc(db, name, id), data);
export const remove = (name, id) => deleteDoc(doc(db, name, id));
export const getSetting = async key => { const s = await getDoc(doc(db, "settings", key)); return s.exists() ? s.data() : null; };
export const setSetting = (key, data) => setDoc(doc(db, "settings", key), data, { merge: true });
export const getBusiness = async () => ({ ...DEFAULT_BUSINESS, ...((await getSetting("business").catch(() => null)) || {}) });

// ---------- Pedidos / agenda ----------
export const createOrder = data => addDoc(collection(db, "orders"), {
  ...data, status: "recebido", createdAt: serverTimestamp()
});
export const listOrders = async () => {
  const s = await getDocs(collection(db, "orders"));
  return s.docs
    .map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAtClient ?? b.createdAt?.seconds ?? 0) - (a.createdAtClient ?? a.createdAt?.seconds ?? 0));
};
export const updateOrder = (id, data) => updateDoc(doc(db, "orders", id), data);
export const getAgenda = async () => ({ blocked: [], ...((await getSetting("agenda").catch(() => null)) || {}) });
export const setAgenda = data => setSetting("agenda", data);

// Caminhos locais (assets/...) recebem o prefixo da página; URLs http ficam como estão
export const imgSrc = (u, base = "") => !u ? "" : /^(https?:|data:)/.test(u) ? u : base + u;
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
