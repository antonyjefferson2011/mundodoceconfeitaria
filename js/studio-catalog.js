/* ================================================================
   Mundo Doce Studio — catálogo compartilhável (HTML)
   O PNG não carrega links. Esta versão gera uma página única, com
   as fotos embutidas e os links de encomenda informados no Studio.
   Nenhum link é inventado: só aparece o que foi digitado.
   ================================================================ */

export function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Aceita apenas http(s) — evita javascript: e links quebrados.
export function safeLink(url) {
  const raw = String(url || "").trim();
  if (!raw) return "";
  try {
    const u = new URL(raw);
    return /^https?:$/.test(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
}

export function catalogFilename(ext = "html") {
  return `catalogo-bolos.${ext}`;
}

export function buildCatalogHtml({ title, subtitle, items = [], business = {}, themeId = "natal" } = {}) {
  const heading = String(title || "").trim() || "Nosso cardápio de bolos";
  const sub = String(subtitle || "").trim();
  const list = (Array.isArray(items) ? items : [])
    .filter(it => it && (it.name || it.img))
    .slice(0, 9);
  const wa = String(business.whatsapp || "").replace(/\D/g, "");
  const handle = String(business.instagram || "").replace(/^@/, "");
  const natal = themeId === "natal";

  const cards = list.map(it => {
    const name = escapeHtml(String(it.name || "").trim() || "Doce da casa");
    const link = safeLink(it.link);
    const price = String(it.price || "").trim();
    const img = it.img ? `<img src="${escapeHtml(it.img)}" alt="${name}" loading="lazy">` : `<span class="ph" aria-hidden="true"></span>`;
    const titleHtml = link
      ? `<h2><a href="${escapeHtml(link)}" target="_blank" rel="noopener">${name}</a></h2>`
      : `<h2>${name}</h2>`;
    const cta = link
      ? `<a class="btn" href="${escapeHtml(link)}" target="_blank" rel="noopener">Encomendar</a>`
      : "";
    return `<article class="card">
      <div class="media">${img}</div>
      <div class="body">
        ${titleHtml}
        ${price ? `<p class="price">${escapeHtml(price)}</p>` : ""}
        ${cta}
      </div>
    </article>`;
  }).join("");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(heading)} · Mundo Doce Confeitaria</title>
<style>
  :root{--cream:#FBF6EE;--paper:#FFFDF8;--ink:#22382F;--soft:#6B7C72;--red:#9B2230;--green:#20453A;--gold:#B08B55;--line:#E9DFCC}
  *{box-sizing:border-box}
  body{margin:0;background:var(--cream);color:var(--ink);font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.5}
  .wrap{max-width:980px;margin:0 auto;padding:28px 20px 48px}
  header{text-align:center;padding:14px 0 22px}
  .eyebrow{display:inline-block;font-size:.68rem;letter-spacing:.14em;text-transform:uppercase;color:var(--red);font-weight:600;border:1px solid #EBD9C4;background:#FFF8EE;border-radius:99px;padding:5px 12px}
  h1{font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;font-size:clamp(1.9rem,5vw,2.8rem);margin:14px 0 6px;line-height:1.08}
  header p{color:var(--soft);margin:0 auto;max-width:56ch;font-size:.95rem}
  .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-top:12px}
  .card{background:var(--paper);border:1px solid var(--line);border-radius:16px;overflow:hidden;box-shadow:0 12px 24px -22px rgba(34,56,47,.6);display:flex;flex-direction:column}
  .media{aspect-ratio:1;background:#F1E7D5;display:grid;place-items:center;overflow:hidden}
  .media img{width:100%;height:100%;object-fit:cover;display:block}
  .ph{width:54px;height:54px;border-radius:50%;background:#E4D7BF}
  .body{padding:12px 13px 14px;display:flex;flex-direction:column;gap:6px;flex:1}
  h2{font-family:"Cormorant Garamond",Georgia,serif;font-size:1.16rem;line-height:1.2;margin:0;font-weight:600}
  h2 a{color:inherit;text-decoration:none;border-bottom:1px solid transparent}
  h2 a:hover{border-color:var(--gold)}
  .price{margin:0;font-weight:600;color:var(--red);font-size:.92rem}
  .btn{margin-top:auto;display:inline-flex;justify-content:center;align-items:center;gap:6px;background:var(--green);color:#FFF8EC;text-decoration:none;font-size:.76rem;font-weight:600;padding:8px 10px;border-radius:8px}
  .btn:hover{background:#2C5A4A}
  .note{font-size:.72rem;color:var(--soft);text-align:center;margin-top:22px}
  footer{text-align:center;margin-top:30px;font-size:.78rem;color:var(--soft)}
  footer a{color:var(--green)}
  @media(max-width:720px){.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}}
  @media(max-width:420px){.grid{grid-template-columns:1fr}}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <span class="eyebrow">${natal ? "Natal Mundo Doce" : "Mundo Doce Confeitaria"}</span>
    <h1>${escapeHtml(heading)}</h1>
    ${sub ? `<p>${escapeHtml(sub)}</p>` : ""}
  </header>
  <main class="grid">${cards}</main>
  ${list.length ? `<p class="note">Toque no nome ou no botão para ver a encomenda de cada bolo.</p>` : `<p class="note">Adicione os bolos no Mundo Doce Studio para montar o catálogo.</p>`}
  <footer>
    Mundo Doce Confeitaria${handle ? ` · <a href="https://www.instagram.com/${escapeHtml(handle)}/" target="_blank" rel="noopener">@${escapeHtml(handle)}</a>` : ""}${wa ? ` · <a href="https://wa.me/${escapeHtml(wa)}" target="_blank" rel="noopener">WhatsApp</a>` : ""}
  </footer>
</div>
</body>
</html>`;
}
