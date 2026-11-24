/* ================================================================
   Mundo Doce Studio — interface do gerador de Stories em lote
   Componente do painel administrativo (js/admin.js monta esta view).
   Tudo roda no navegador: nenhuma foto sai do computador.
   ================================================================ */

import { getBusiness, esc } from "./db.js";
import { DEFAULT_BUSINESS } from "./config.js";
import {
  THEMES, OBJECTIVES, DECO_LEVELS, LAYOUTS, FOCUS_OPTIONS,
  renderStory, loadAssets, loadImage, loadFonts, pickLayout,
  storyFilename, formatPrice, themeById, hashString
} from "./studio-engine.js";
import { autoCopy } from "./studio-texts.js";
import { createZip } from "./studio-zip.js";

let activeAbort = null;

const ICONS = {
  spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/></svg>',
  upload: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0L8 8m4-4 4 4"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>',
  download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v12m0 0 4-4m-4 4-4-4"/><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>',
  zip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14v18l-7-3-7 3z"/><path d="M10 3v2h2V3M10 7v2h2V7M10 11v2h2v-2"/></svg>'
};

export function mountStudio(root) {
  if (!root) return;
  if (activeAbort) activeAbort.abort();
  const ctrl = new AbortController();
  activeAbort = ctrl;
  const { signal } = ctrl;

  const q = sel => root.querySelector(sel);
  const qa = sel => Array.from(root.querySelectorAll(sel));

  const state = {
    items: [],
    theme: "natal",
    objective: "divulgar",
    texts: { title: "", subtitle: "", cta: "", price: "", whatsapp: "" },
    batch: null,
    generating: false,
    business: { ...DEFAULT_BUSINESS },
    logo: null,
    assets: null,
    invalid: []
  };

  let assetsPromise = null;
  let fontsPromise = null;
  let toastTimer = 0;
  let pending = 0;

  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : "it-" + Date.now() + "-" + Math.random().toString(16).slice(2));

  /* ---------------- estrutura ---------------- */
  root.innerHTML = `
    <div class="studio">
      <header class="st-hero">
        <div class="st-hero-copy">
          <span class="st-eyebrow">${ICONS.spark} Mundo Doce Studio</span>
          <h2>Stories em lote</h2>
          <p>Selecione as fotos do lote, escolha o tema e gere artes verticais 1080 × 1920 prontas para publicar. Tudo é processado aqui no navegador.</p>
        </div>
        <div class="st-hero-badges">
          <span>9:16</span><span>1080 × 1920</span><span>PNG</span>
        </div>
      </header>

      <div class="st-layout">
        <div class="st-side">
          <section class="st-card">
            <div class="st-card-head">
              <h3><span class="st-step">1</span> Fotos do lote</h3>
              <span class="st-pill" id="st-count">0 fotos</span>
            </div>
            <div class="st-drop" id="st-drop" role="button" tabindex="0" aria-label="Adicionar fotos ao lote">
              <span class="st-drop-ico">${ICONS.upload}</span>
              <b>Arraste as fotos aqui</b>
              <small>JPG, PNG ou WEBP · várias de uma vez</small>
              <div class="st-drop-actions">
                <button type="button" class="st-primary sm" data-s="pick">Escolher fotos</button>
                <button type="button" class="st-ghost sm" data-s="pick-folder">Escolher pasta</button>
              </div>
            </div>
            <input type="file" id="st-file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" multiple hidden>
            <input type="file" id="st-folder" webkitdirectory directory multiple hidden>
            <div class="st-invalid" id="st-invalid" hidden></div>
            <div class="st-thumbs" id="st-thumbs"></div>
            <div class="st-thumbs-foot" id="st-thumbs-foot" hidden>
              <button class="st-link" data-s="pick">+ Adicionar mais fotos</button>
              <button class="st-link danger" data-s="clear">Limpar lote</button>
            </div>
          </section>

          <section class="st-card">
            <div class="st-card-head"><h3><span class="st-step">2</span> Tema visual</h3></div>
            <div class="st-themes" id="st-themes"></div>

            <div class="st-card-head st-gap"><h3><span class="st-step">3</span> Objetivo</h3></div>
            <div class="st-chips" id="st-objectives"></div>

            <div class="st-card-head st-gap"><h3><span class="st-step">4</span> Textos <span class="st-optional">opcional</span></h3></div>
            <p class="st-hint">Em branco, o Studio escreve frases curtas conforme o objetivo — sem inventar preço, sabor, ingrediente ou promoção.</p>
            <div class="st-fields">
              <label class="st-full">Frase principal<input data-s="text" data-field="title" maxlength="90" placeholder="Automático" value="${esc(state.texts.title)}"></label>
              <label class="st-full">Texto secundário<input data-s="text" data-field="subtitle" maxlength="120" placeholder="Automático" value="${esc(state.texts.subtitle)}"></label>
              <label class="st-full">Chamada para ação<input data-s="text" data-field="cta" maxlength="40" placeholder="Automático" value="${esc(state.texts.cta)}"></label>
              <label>Preço<input data-s="text" data-field="price" data-price inputmode="decimal" maxlength="24" placeholder="opcional" value="${esc(state.texts.price)}"></label>
              <label>WhatsApp<input data-s="text" data-field="whatsapp" maxlength="24" placeholder="opcional" value="${esc(state.texts.whatsapp)}"></label>
            </div>

            <div class="st-run">
              <button class="st-generate" data-s="generate" disabled>
                ${ICONS.spark}
                <span id="st-gen-label">Gerar Stories</span>
              </button>
              <p class="st-run-note" id="st-run-note">Adicione fotos para começar.</p>
            </div>
          </section>
        </div>

        <section class="st-card st-results">
          <div class="st-results-head">
            <div>
              <h3>Stories gerados</h3>
              <p id="st-results-sub">Nenhuma arte ainda — adicione fotos e clique em gerar.</p>
            </div>
            <div class="st-results-actions">
              <button class="st-ghost sm" data-s="select-all" disabled>Selecionar todos</button>
              <button class="st-primary sm" data-s="zip" disabled>${ICONS.zip}<span id="st-zip-label">Baixar todos (ZIP)</span></button>
            </div>
          </div>

          <div class="st-progress" id="st-progress" hidden>
            <div class="st-progress-top">
              <b id="st-p-label">Gerando…</b>
              <span id="st-p-count"></span>
            </div>
            <div class="st-bar"><i id="st-p-bar"></i></div>
            <div class="st-progress-meta">
              <span id="st-p-left"></span>
              <span id="st-p-err"></span>
            </div>
          </div>

          <div class="st-empty" id="st-empty">
            <div class="st-empty-art" aria-hidden="true">
              <span class="st-empty-card a"></span>
              <span class="st-empty-card b"></span>
              <span class="st-empty-card c"></span>
            </div>
            <b>Suas artes aparecem aqui</b>
            <span>Adicione as fotos, escolha o tema e gere o lote inteiro de uma vez.</span>
          </div>

          <div class="st-gallery" id="st-gallery"></div>
        </section>
      </div>

      <div class="st-modal" id="st-modal" hidden></div>
      <div class="st-lightbox" id="st-lightbox" hidden></div>
      <div class="st-toast" id="st-toast" role="status" aria-live="polite"></div>
    </div>`;

  const el = {
    drop: q("#st-drop"),
    file: q("#st-file"),
    folder: q("#st-folder"),
    count: q("#st-count"),
    thumbs: q("#st-thumbs"),
    thumbsFoot: q("#st-thumbs-foot"),
    invalid: q("#st-invalid"),
    themes: q("#st-themes"),
    objectives: q("#st-objectives"),
    generate: q("[data-s=generate]"),
    genLabel: q("#st-gen-label"),
    runNote: q("#st-run-note"),
    gallery: q("#st-gallery"),
    empty: q("#st-empty"),
    progress: q("#st-progress"),
    pLabel: q("#st-p-label"),
    pCount: q("#st-p-count"),
    pBar: q("#st-p-bar"),
    pLeft: q("#st-p-left"),
    pErr: q("#st-p-err"),
    resultsSub: q("#st-results-sub"),
    zip: q("[data-s=zip]"),
    zipLabel: q("#st-zip-label"),
    selectAll: q("[data-s=select-all]"),
    modal: q("#st-modal"),
    lightbox: q("#st-lightbox"),
    toast: q("#st-toast")
  };

  /* ---------------- utilidades ---------------- */
  function notify(msg, bad) {
    el.toast.textContent = msg;
    el.toast.className = "st-toast show" + (bad ? " bad" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.className = "st-toast"; }, 3200);
  }

  function debounce(fn, ms) {
    let t = 0;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  }

  function canvasToBlob(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Falha ao exportar a imagem.")), "image/png");
    });
  }

  function saveBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  function labelFromName(name) {
    const base = String(name).replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
    const lower = base.toLowerCase();
    if (base.length < 4 || base.length > 70) return "";
    if (/\d/.test(base)) return "";
    if (!/[a-zà-ú]/i.test(base)) return "";
    if (/^(img|image|dsc|dscn|photo|foto|fotos|fotografia|screenshot|captura|whatsapp|download|sem nome|untitled|nova|novo|final|editada?)$/i.test(lower)) return "";
    return base.replace(/(^|\s)\p{L}/gu, c => c.toUpperCase());
  }

  function ensureAssets() {
    if (!assetsPromise) {
      assetsPromise = loadAssets()
        .then(a => { state.assets = a; return a; })
        .catch(() => { state.assets = {}; return {}; });
    }
    return assetsPromise;
  }

  function ensureFonts() {
    if (!fontsPromise) fontsPromise = loadFonts();
    return fontsPromise;
  }

  async function ensureLogo() {
    if (state.logo) return state.logo;
    try { state.logo = await loadImage("../assets/img/logo.jpg"); }
    catch (e) { state.logo = null; }
    return state.logo;
  }

  function contactFor() {
    const batchTexts = state.batch?.texts || state.texts;
    return {
      handle: state.business.instagram || "",
      whatsapp: batchTexts.whatsapp?.trim() || state.business.whatsappLabel || ""
    };
  }

  /* ---------------- upload ---------------- */
  async function addFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    state.invalid = [];
    let added = 0;

    for (const file of files) {
      const typeOk = /^image\/(jpeg|png|webp)$/i.test(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name);
      if (!typeOk) { state.invalid.push(`${file.name} — formato não suportado`); continue; }
      if (file.size > 32 * 1024 * 1024) { state.invalid.push(`${file.name} — maior que 32 MB`); continue; }
      if (state.items.some(it => it.name === file.name && it.size === file.size)) {
        state.invalid.push(`${file.name} — já está no lote`); continue;
      }
      let url = "";
      let img = null;
      try {
        url = URL.createObjectURL(file);
        img = await loadImage(url);
      } catch (e) {
        if (url) URL.revokeObjectURL(url);
        state.invalid.push(`${file.name} — não foi possível ler a imagem`);
        continue;
      }
      state.items.push({
        id: newId(),
        file,
        name: file.name,
        size: file.size,
        url,
        img,
        label: labelFromName(file.name),
        status: "fila",
        error: "",
        preview: null,
        blob: null,
        layout: null,
        variant: 0,
        deco: null,
        focus: null,
        overrideTexts: {},
        priceOverride: null,
        showPrice: true,
        auto: null,
        index: state.items.length,
        selected: true
      });
      added++;
    }

    renderThumbs();
    renderInvalid();
    updateControls();
    if (added) notify(`${added} foto(s) adicionada(s) ao lote.`);
    if (state.items.length && !el.gallery.children.length) renderGallery();
  }

  function removeItem(item) {
    if (!item || state.generating) return;
    if (item.url) URL.revokeObjectURL(item.url);
    state.items = state.items.filter(it => it.id !== item.id);
    state.items.forEach((it, i) => { it.index = i; });
    renderThumbs();
    renderGallery();
    updateControls();
  }

  function clearAll() {
    if (state.generating || !state.items.length) return;
    state.items.forEach(it => { if (it.url) URL.revokeObjectURL(it.url); });
    state.items = [];
    state.invalid = [];
    renderThumbs();
    renderInvalid();
    renderGallery();
    updateControls();
    notify("Lote limpo.");
  }

  function renderThumbs() {
    el.thumbs.innerHTML = state.items.map(it => `
      <div class="st-thumb${it.label ? " named" : ""}" data-id="${it.id}">
        <img src="${it.url}" alt="">
        <button class="st-thumb-x" data-s="remove" aria-label="Remover ${esc(it.name)}">✕</button>
        <span title="${esc(it.name)}">${esc(it.name)}</span>
      </div>`).join("");
    el.thumbsFoot.hidden = !state.items.length;
    el.count.textContent = `${state.items.length} foto${state.items.length === 1 ? "" : "s"}`;
    el.count.classList.toggle("has", state.items.length > 0);
  }

  function renderInvalid() {
    if (!state.invalid.length) { el.invalid.hidden = true; el.invalid.innerHTML = ""; return; }
    el.invalid.hidden = false;
    el.invalid.innerHTML = `
      <b>${state.invalid.length} arquivo(s) ignorado(s)</b>
      <ul>${state.invalid.slice(0, 6).map(m => `<li>${esc(m)}</li>`).join("")}</ul>
      ${state.invalid.length > 6 ? `<small>e mais ${state.invalid.length - 6}…</small>` : ""}
      <button class="st-link" data-s="dismiss-invalid">Fechar aviso</button>`;
  }

  /* ---------------- configuração ---------------- */
  function renderThemes() {
    el.themes.innerHTML = THEMES.map(t => `
      <button type="button" class="st-theme${state.theme === t.id ? " on" : ""}" data-s="theme" data-value="${t.id}" aria-pressed="${state.theme === t.id}">
        <span class="st-swatches">${t.swatch.map(c => `<i style="background:${c}"></i>`).join("")}</span>
        <b>${esc(t.label)}</b>
      </button>`).join("");
  }

  function renderObjectives() {
    el.objectives.innerHTML = OBJECTIVES.map(o => `
      <button type="button" class="st-chip${state.objective === o.id ? " on" : ""}" data-s="objective" data-value="${o.id}" aria-pressed="${state.objective === o.id}">${esc(o.label)}</button>`).join("");
  }

  function updateControls() {
    const count = state.items.length;
    el.generate.disabled = !count || state.generating;
    if (state.generating) {
      const done = state.items.filter(i => i.status === "pronto" || i.status === "erro").length;
      el.genLabel.textContent = `Gerando… ${done}/${count}`;
      el.runNote.textContent = "Processando as artes em 1080 × 1920.";
    } else {
      el.genLabel.textContent = count > 1 ? `Gerar ${count} Stories` : "Gerar Stories";
      const theme = themeById(state.theme).label;
      el.runNote.textContent = count
        ? `${count} foto(s) · tema ${theme} · objetivo ${OBJECTIVES.find(o => o.id === state.objective)?.label || ""}`
        : "Adicione fotos para começar.";
    }
    updateExport();
  }

  function updateExport() {
    const ready = state.items.filter(i => i.status === "pronto");
    const chosen = ready.filter(i => i.selected);
    el.zip.disabled = !chosen.length || state.generating;
    el.zipLabel.textContent = chosen.length
      ? `Baixar todos (ZIP · ${chosen.length})`
      : "Baixar todos (ZIP)";
    el.selectAll.disabled = !ready.length || state.generating;
    el.selectAll.textContent = ready.length && chosen.length === ready.length ? "Desmarcar todos" : "Selecionar todos";
    if (ready.length) {
      el.resultsSub.textContent = `${ready.length} story(s) pronto(s) · ${state.items.length - ready.length} pendente(s)`;
    } else if (state.items.length) {
      el.resultsSub.textContent = `${state.items.length} foto(s) no lote · nada gerado ainda`;
    } else {
      el.resultsSub.textContent = "Nenhuma arte ainda — adicione fotos e clique em gerar.";
    }
  }

  function updateProgress(final) {
    const total = state.items.length;
    const ok = state.items.filter(i => i.status === "pronto").length;
    const err = state.items.filter(i => i.status === "erro").length;
    const done = ok + err;
    el.pCount.textContent = `${done} de ${total}`;
    el.pBar.style.width = total ? `${Math.round((done / total) * 100)}%` : "0%";
    el.pLeft.textContent = final
      ? `${ok} pronto(s)${err ? ` · ${err} com erro` : ""}`
      : `${Math.max(0, total - done)} restante(s)`;
    el.pErr.textContent = err ? `${err} arquivo(s) com erro` : "";
    el.pLabel.textContent = final
      ? (err ? "Geração concluída com avisos" : "Geração concluída")
      : "Gerando seus Stories…";
  }

  /* ---------------- galeria ---------------- */
  const STATUS = {
    fila: { label: "Na fila", cls: "wait" },
    gerando: { label: "Gerando…", cls: "run" },
    pronto: { label: "Pronto", cls: "ok" },
    erro: { label: "Erro", cls: "err" }
  };

  function itemCard(it) {
    const st = STATUS[it.status] || STATUS.fila;
    const layout = it.layout != null ? LAYOUTS[it.layout]?.label : "";
    const preview = it.preview
      ? `<img src="${it.preview}" alt="Prévia do story de ${esc(it.name)}" loading="lazy">`
      : `<span class="st-shot-empty">${it.status === "gerando" ? '<i class="st-spin"></i>' : ICONS.spark}</span>`;
    return `<article class="st-item ${it.status}" data-id="${it.id}">
      <button type="button" class="st-shot" data-s="zoom" ${it.preview ? "" : "disabled"} aria-label="Ampliar story de ${esc(it.name)}">
        ${preview}
        <span class="st-status ${st.cls}">${st.label}</span>
        ${layout && it.status === "pronto" ? `<span class="st-tag">${esc(layout)}</span>` : ""}
      </button>
      <div class="st-item-body">
        <p class="st-file" title="${esc(it.name)}">${esc(it.name)}</p>
        <p class="st-item-note">${it.status === "erro" ? esc(it.error || "Falha ao gerar") : it.status === "pronto" ? esc(it.label || "Arte pronta para publicar") : it.status === "gerando" ? "Compondo a arte…" : "Aguardando geração"}</p>
        <div class="st-item-actions">
          <button class="st-mini" data-s="edit" ${it.status === "pronto" ? "" : "disabled"}>Editar</button>
          <button class="st-mini" data-s="regen" ${it.status === "pronto" ? "" : "disabled"}>Regenerar</button>
          <button class="st-mini" data-s="dl" ${it.status === "pronto" ? "" : "disabled"}>Baixar</button>
        </div>
        <label class="st-export-check">
          <input type="checkbox" data-s="toggle" ${it.selected ? "checked" : ""} ${it.status === "pronto" ? "" : "disabled"}>
          <span>Incluir no ZIP</span>
        </label>
      </div>
    </article>`;
  }

  function renderGallery() {
    el.gallery.innerHTML = state.items.map(itemCard).join("");
    el.empty.hidden = state.items.length > 0;
    updateExport();
  }

  function syncCard(it) {
    const current = root.querySelector(`.st-gallery .st-item[data-id="${it.id}"]`);
    if (!current) { renderGallery(); return; }
    const tmp = document.createElement("div");
    tmp.innerHTML = itemCard(it);
    const next = tmp.firstElementChild;
    if (next) current.replaceWith(next);
    updateExport();
  }

  /* ---------------- geração ---------------- */
  function effectiveTexts(it) {
    const batch = state.batch || { theme: state.theme, objective: state.objective, texts: state.texts };
    const auto = it.auto || { title: "", subtitle: "", cta: "" };
    const ov = it.overrideTexts || {};
    const pick = (v, fallback) => (v != null && String(v).trim() !== "" ? String(v).trim() : fallback);
    const priceRaw = it.priceOverride != null ? it.priceOverride : (batch.texts.price || "");
    const price = formatPrice(priceRaw);
    return {
      kicker: themeById(batch.theme).kicker,
      title: pick(ov.title, pick(batch.texts.title, it.label || auto.title)),
      subtitle: pick(ov.subtitle, pick(batch.texts.subtitle, auto.subtitle)),
      cta: pick(ov.cta, pick(batch.texts.cta, auto.cta)),
      price: it.showPrice === false ? "" : price,
      kickerLabel: OBJECTIVES.find(o => o.id === batch.objective)?.kicker || ""
    };
  }

  async function renderItem(it, opts = {}) {
    if (!opts.quiet) {
      it.status = "gerando";
      it.error = "";
      syncCard(it);
      updateProgress(false);
      updateControls();
    }
    try {
      await ensureAssets();
      await ensureFonts();
      await ensureLogo();
      const canvas = document.createElement("canvas");
      renderStory(canvas, {
        img: it.img,
        themeId: (state.batch || { theme: state.theme }).theme,
        layoutIndex: it.layout ?? pickLayout(it.index, it.variant || 0),
        decoLevel: it.deco ?? 2,
        focus: it.focus || "center",
        texts: effectiveTexts(it),
        assets: state.assets,
        logo: state.logo,
        seed: hashString(`${it.name}|${it.layout}|${it.variant}|${state.batch?.theme || state.theme}`),
        contact: contactFor()
      });
      const blob = await canvasToBlob(canvas);
      const prev = document.createElement("canvas");
      prev.width = 432;
      prev.height = 768;
      const pctx = prev.getContext("2d");
      pctx.imageSmoothingQuality = "high";
      pctx.drawImage(canvas, 0, 0, prev.width, prev.height);
      it.preview = prev.toDataURL("image/jpeg", 0.86);
      it.blob = blob;
      it.status = "pronto";
      canvas.width = 0;
      canvas.height = 0;
    } catch (e) {
      it.status = "erro";
      it.error = e?.message || "Falha ao compor a arte";
    }
    syncCard(it);
    updateProgress(!state.generating);
    updateControls();
  }

  async function generate() {
    if (state.generating) return;
    if (!state.items.length) { notify("Adicione pelo menos uma foto.", true); return; }

    state.generating = true;
    state.batch = {
      theme: state.theme,
      objective: state.objective,
      texts: { ...state.texts }
    };
    state.items.forEach((it, i) => {
      it.index = i;
      it.status = "fila";
      it.error = "";
      it.preview = null;
      it.blob = null;
      it.auto = null;
      if (it.layout == null) it.layout = pickLayout(i, it.variant || 0);
    });
    updateControls();
    renderGallery();
    el.progress.hidden = false;
    updateProgress(false);
    el.pLabel.textContent = "Preparando elementos gráficos…";

    const used = new Set();
    state.items.forEach(it => {
      it.auto = autoCopy({
        objective: state.batch.objective,
        theme: state.batch.theme,
        seed: `${it.name}|${hashString(it.name)}`,
        used
      });
    });

    for (const it of state.items) {
      await renderItem(it);
      await new Promise(r => setTimeout(r, 0));
    }

    state.generating = false;
    updateProgress(true);
    updateControls();
    const ok = state.items.filter(i => i.status === "pronto").length;
    const err = state.items.filter(i => i.status === "erro").length;
    notify(err ? `${ok} story(s) pronto(s), ${err} com erro.` : `${ok} story(s) gerado(s) com sucesso.`, err > 0);
  }

  async function regenerate(it) {
    if (!it || state.generating) return;
    it.variant = (it.variant || 0) + 1;
    it.layout = pickLayout(it.index, it.variant);
    if (it.overrideTexts && "layout" in it.overrideTexts) delete it.overrideTexts.layout;
    await renderItem(it);
    if (!el.modal.hidden) refreshEditorPreview(it);
    notify("Nova composição gerada para " + (it.label || it.name) + ".");
  }

  function restoreComposition(it) {
    it.variant = 0;
    it.layout = pickLayout(it.index, 0);
    it.deco = null;
    it.focus = null;
    it.overrideTexts = {};
    it.priceOverride = null;
    it.showPrice = true;
    renderItem(it).then(() => {
      if (!el.modal.hidden) openEditor(it);
      notify("Composição original restaurada.");
    });
  }

  /* ---------------- downloads ---------------- */
  function downloadItem(it) {
    if (!it?.blob) { notify("Arte ainda não está pronta.", true); return; }
    const name = storyFilename(itemsIndex(it) + 1, it.label);
    saveBlob(it.blob, name);
    notify("Baixando " + name);
  }

  function itemsIndex(it) {
    return Math.max(0, state.items.indexOf(it));
  }

  async function downloadZip(btn) {
    const chosen = state.items.filter(i => i.selected && i.status === "pronto" && i.blob);
    if (!chosen.length) { notify("Nenhuma arte selecionada para exportar.", true); return; }
    btn.disabled = true;
    const previous = el.zipLabel.textContent;
    el.zipLabel.textContent = "Montando ZIP…";
    try {
      const files = [];
      for (const it of chosen) {
        const buffer = await it.blob.arrayBuffer();
        files.push({
          name: storyFilename(itemsIndex(it) + 1, it.label),
          data: new Uint8Array(buffer)
        });
      }
      const zip = createZip(files);
      saveBlob(new Blob([zip], { type: "application/zip" }), "mundo-doce-stories.zip");
      notify(`ZIP com ${files.length} story(s) gerado.`);
    } catch (e) {
      notify("Não foi possível montar o ZIP: " + (e?.message || e), true);
    } finally {
      el.zipLabel.textContent = previous;
      updateExport();
    }
  }

  /* ---------------- modal de edição ---------------- */
  function refreshEditorPreview(it) {
    const img = el.modal.querySelector("#st-edit-preview");
    if (img && it.preview) img.src = it.preview;
  }

  function openEditor(it) {
    if (!it || it.status !== "pronto") return;
    const t = effectiveTexts(it);
    const priceRaw = it.priceOverride != null ? it.priceOverride : ((state.batch || state).texts.price || "");
    const layoutValue = it.layout == null ? "" : String(it.layout);
    const decoValue = it.deco == null ? "2" : String(it.deco);
    el.modal.innerHTML = `
      <div class="st-modal-backdrop" data-s="close-modal"></div>
      <div class="st-modal-card" role="dialog" aria-modal="true" aria-label="Editar story">
        <div class="st-modal-head">
          <div>
            <h3>Editar story</h3>
            <p title="${esc(it.name)}">${esc(it.name)}</p>
          </div>
          <button class="st-icon-btn" data-s="close-modal" aria-label="Fechar">✕</button>
        </div>
        <div class="st-modal-body">
          <div class="st-modal-view"><img id="st-edit-preview" src="${it.preview || ""}" alt="Prévia ampliada do story"></div>
          <div class="st-modal-fields">
            <label>Título<textarea data-edit="title" rows="2" maxlength="90">${esc(t.title)}</textarea></label>
            <label>Subtítulo<textarea data-edit="subtitle" rows="2" maxlength="120">${esc(t.subtitle)}</textarea></label>
            <label>Chamada para ação<input data-edit="cta" maxlength="40" value="${esc(t.cta)}"></label>
            <div class="st-modal-row">
              <label>Preço<input data-edit="price" data-price inputmode="decimal" maxlength="24" value="${esc(priceRaw)}" placeholder="sem preço"></label>
              <label class="st-check"><input type="checkbox" data-edit="showPrice" ${it.showPrice === false ? "" : "checked"}> Mostrar preço</label>
            </div>
            <label>Layout
              <select data-edit="layout">
                <option value="">Automático do lote</option>
                ${LAYOUTS.map((l, i) => `<option value="${i}"${layoutValue === String(i) ? " selected" : ""}>${esc(l.label)}</option>`).join("")}
              </select>
            </label>
            <div class="st-modal-row">
              <label>Decoração
                <select data-edit="deco">
                  ${DECO_LEVELS.map(d => `<option value="${d.id}"${decoValue === String(d.id) ? " selected" : ""}>${esc(d.label)}</option>`).join("")}
                </select>
              </label>
              <label>Posição da imagem
                <select data-edit="focus">
                  <option value=""${it.focus ? "" : " selected"}>Centro (padrão)</option>
                  ${FOCUS_OPTIONS.map(f => `<option value="${f.id}"${it.focus === f.id ? " selected" : ""}>${esc(f.label)}</option>`).join("")}
                </select>
              </label>
            </div>
            <p class="st-hint">As alterações aparecem na arte na hora. O título vazio volta ao texto automático.</p>
            <div class="st-modal-actions">
              <button class="st-ghost sm" data-s="restore">Restaurar composição original</button>
              <button class="st-primary sm" data-s="close-modal">Concluir</button>
            </div>
          </div>
        </div>
      </div>`;
    el.modal.hidden = false;
    el.modal.dataset.item = it.id;

    const schedule = debounce(async () => {
      await renderItem(it, { quiet: true });
      refreshEditorPreview(it);
    }, 220);

    el.modal.querySelectorAll("[data-edit]").forEach(input => {
      const apply = () => {
        const key = input.dataset.edit;
        if (key === "price") it.priceOverride = input.value;
        else if (key === "showPrice") it.showPrice = input.checked;
        else if (key === "layout") {
          it.layout = input.value === "" ? pickLayout(it.index, it.variant || 0) : Number(input.value);
        } else if (key === "deco") it.deco = Number(input.value);
        else if (key === "focus") it.focus = input.value === "" ? null : input.value;
        else it.overrideTexts = { ...it.overrideTexts, [key]: input.value };
        schedule();
      };
      input.addEventListener("input", apply, { signal });
      input.addEventListener("change", apply, { signal });
    });
    el.modal.querySelectorAll("[data-edit='price']").forEach(i => {
      i.addEventListener("blur", () => { i.value = formatPrice(i.value); }, { signal });
    });
  }

  function closeModal() {
    el.modal.hidden = true;
    el.modal.innerHTML = "";
    el.lightbox.hidden = true;
    el.lightbox.innerHTML = "";
  }

  function openLightbox(it) {
    if (!it?.preview) return;
    el.lightbox.innerHTML = `
      <button class="st-lb-backdrop" data-s="close-modal" aria-label="Fechar visualização"></button>
      <div class="st-lb" role="dialog" aria-modal="true" aria-label="Story de ${esc(it.name)}">
        <img src="${it.preview}" alt="Story de ${esc(it.name)}">
        <div class="st-lb-bar">
          <span title="${esc(it.name)}">${esc(it.name)}</span>
          <div>
            <button class="st-ghost sm" data-s="close-modal">Fechar</button>
            <button class="st-primary sm" data-s="dl-lightbox">${ICONS.download} Baixar PNG</button>
          </div>
        </div>
      </div>`;
    el.lightbox.hidden = false;
    el.lightbox.dataset.current = it.id;
  }

  /* ---------------- eventos ---------------- */
  const openPicker = () => el.file.click();

  root.addEventListener("click", async e => {
    const trigger = e.target.closest("[data-s]");
    if (!trigger) return;
    const action = trigger.dataset.s;
    const itemEl = trigger.closest(".st-item");
    const item = itemEl ? state.items.find(i => i.id === itemEl.dataset.id) : null;
    const thumbEl = trigger.closest(".st-thumb");
    const thumbItem = thumbEl ? state.items.find(i => i.id === thumbEl.dataset.id) : null;

    switch (action) {
      case "pick": openPicker(); break;
      case "pick-folder": el.folder.click(); break;
      case "clear": clearAll(); break;
      case "remove": removeItem(thumbItem); break;
      case "dismiss-invalid": state.invalid = []; renderInvalid(); break;
      case "theme":
        state.theme = trigger.dataset.value;
        renderThemes();
        updateControls();
        break;
      case "objective":
        state.objective = trigger.dataset.value;
        renderObjectives();
        updateControls();
        break;
      case "generate": generate(); break;
      case "select-all": {
        const ready = state.items.filter(i => i.status === "pronto");
        const allOn = ready.length > 0 && ready.every(i => i.selected);
        ready.forEach(i => { i.selected = !allOn; });
        renderGallery();
        updateExport();
        break;
      }
      case "zip": downloadZip(trigger); break;
      case "zoom": openLightbox(item); break;
      case "edit": openEditor(item); break;
      case "regen": regenerate(item); break;
      case "dl": downloadItem(item); break;
      case "restore": {
        const editItem = state.items.find(i => i.id === el.modal.dataset.item);
        if (editItem) restoreComposition(editItem);
        break;
      }
      case "close-modal": closeModal(); break;
      case "dl-lightbox": {
        const it = state.items.find(i => i.id === el.lightbox.dataset.current);
        if (it) downloadItem(it);
        break;
      }
      default: break;
    }
  }, { signal });

  root.addEventListener("change", e => {
    const t = e.target;
    if (t.dataset.s === "toggle") {
      const wrap = t.closest(".st-item");
      const it = wrap ? state.items.find(i => i.id === wrap.dataset.id) : null;
      if (it) { it.selected = t.checked; updateExport(); }
    }
    if (t.dataset.s === "text") {
      state.texts[t.dataset.field] = t.value;
      updateControls();
    }
  }, { signal });

  root.addEventListener("input", e => {
    const t = e.target;
    if (t.dataset.s === "text") state.texts[t.dataset.field] = t.value;
  }, { signal });

  root.addEventListener("blur", e => {
    const t = e.target;
    if (t.dataset && "price" in t.dataset && t.dataset.s === "text") t.value = formatPrice(t.value);
  }, true);

  el.file.addEventListener("change", e => {
    addFiles(e.target.files);
    e.target.value = "";
  }, { signal });

  el.folder.addEventListener("change", e => {
    addFiles(e.target.files);
    e.target.value = "";
  }, { signal });

  ["dragenter", "dragover"].forEach(ev => el.drop.addEventListener(ev, e => {
    e.preventDefault();
    el.drop.classList.add("over");
  }, { signal }));
  ["dragleave", "dragend"].forEach(ev => el.drop.addEventListener(ev, e => {
    if (ev === "dragleave" && el.drop.contains(e.relatedTarget)) return;
    el.drop.classList.remove("over");
  }, { signal }));
  el.drop.addEventListener("drop", e => {
    e.preventDefault();
    el.drop.classList.remove("over");
    addFiles(e.dataTransfer?.files);
  }, { signal });
  el.drop.addEventListener("click", e => {
    if (e.target.closest("[data-s]")) return;
    openPicker();
  }, { signal });
  el.drop.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPicker(); }
  }, { signal });

  // evita que o navegador abra a imagem ao soltar fora da área
  root.addEventListener("dragover", e => e.preventDefault(), { signal });
  root.addEventListener("drop", e => e.preventDefault(), { signal });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && (!el.modal.hidden || !el.lightbox.hidden)) closeModal();
  }, { signal });

  /* ---------------- boot ---------------- */
  renderThemes();
  renderObjectives();
  renderGallery();
  updateControls();
  ensureFonts();
  (async () => {
    try {
      const business = await getBusiness();
      if (!signal.aborted) state.business = { ...DEFAULT_BUSINESS, ...business };
    } catch (e) { /* mantém os dados padrão */ }
  })();
}
