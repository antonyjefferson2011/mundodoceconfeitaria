export const imgSrc = (u, base = "") => !u ? "" : /^(https?:|data:)/.test(u) ? u : base + u;
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
