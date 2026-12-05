/* ================================================================
   Mundo Doce Studio — interface do gerador de artes
   - Stories em lote (1080 × 1920)
   - Tabela de 9 bolos (catálogo vertical)
   Tudo roda no navegador: nenhuma foto sai do computador.
   ================================================================ */

import { getBusiness, listSafe, esc } from "./db.js";
import { DEFAULT_BUSINESS } from "./config.js";
import {
  THEMES, OBJECTIVES, DECO_LEVELS, LAYOUTS, FOCUS_OPTIONS, CATALOG_STYLES, CATALOG_FORMATS, SAFE,
  renderStory, renderCatalog, loadAssets, loadImage, loadFonts, pickLayout,
  storyFilename, slugify, formatPrice, themeById, hashString
} from "./studio-engine.js";
import { autoCopy } from "./studio-texts.js";
import { createZip } from "./studio-zip.js";
import { buildCatalogHtml, catalogFilename, safeLink } from "./studio-catalog.js";
import { formatById, applyPlanEdits, normalizePlan, THEME_HINTS } from "../lib/composition.js";
import { renderComposition, compositionPreview } from "./studio-compose.js";
import { loadAssetManifest, loadAssetCategory, manifestForPrompt } from "./studio-assets.js";

let activeAbort = null;

const ICONS = {
  spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/></svg>',
  upload: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0L8 8m4-4 4 4"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>',
  download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v12m0 0 4-4m-4 4-4-4"/><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>',
  zip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14v18l-7-3-7 3z"/><path d="M10 3v2h2V3M10 7v2h2V7M10 11v2h2v-2"/></svg>',
  image: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M4 18l5-5 4 4 3-2 4 3"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.4 1.4"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.4-1.4"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
};

const ALIGN_LABEL = { auto: "Auto", left: "Esq.", center: "Centro", right: "Dir." };
const ALIGN_ICON = { auto: "↔", left: "⇤", center: "↔", right: "⇥" };

export function mountStudio(root) {
  if (!root) return;
  if (activeAbort) activeAbort.abort();
  const ctrl = new AbortController();
  activeAbort = ctrl;
  const { signal } = ctrl;

  const q = sel => root.querySelector(sel);
  const qa = sel => Array.from(root.querySelectorAll(sel));

  const state = {
    mode: "stories",
    items: [],
    theme: "natal",
    objective: "divulgar",
    texts: { title: "", subtitle: "", cta: "", price: "", whatsapp: "" },
    deco: "auto",
    focus: "",
    batch: null,
    generating: false,
    business: { ...DEFAULT_BUSINESS },
    logo: null,
    assets: null,
    invalid: [],
    assetManifest: null,
    aiAssets: null,
    mass: {
      products: [],
      selected: [],
      quantity: 3,
      formats: ["story"],
      objective: "divulgar",
      theme: "natal",
      info: "",
      price: "",
      model: "",
      includeContact: true,
      running: false,
      items: [],
      warnings: [],
      api: null,
      total: 0,
      done: 0
    }
  };

  const catalog = {
    items: [],
    title: "",
    subtitle: "",
    theme: "natal",
    style: "classico",
    format: "grade",
    preview: null,
    blob: null,
    generating: false,
    queued: false,
    picking: ""
  };

  let assetsPromise = null;
  let fontsPromise = null;
  let toastTimer = 0;
  let editorTimer = 0;
  let modalCtrl = null;
  let catalogTimer = 0;

  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : "it-" + Date.now() + "-" + Math.random().toString(16).slice(2));

  /* ---------------- estrutura ---------------- */
  root.innerHTML = `
    <div class="studio">
      <header class="st-hero">
        <div class="st-hero-copy">
          <span class="st-eyebrow">${ICONS.spark} Mundo Doce Studio</span>
          <h2>Suas artes, do seu jeito</h2>
          <p>Monte Stories em lote ou uma tabela de bolos. Depois de gerar, é só clicar em editar para corrigir textos, preço e posição — o download sai já com a sua versão.</p>
        </div>
        <div class="st-hero-badges">
          <span>9:16</span><span>1080 × 1920</span><span>PNG</span>
        </div>
      </header>

      <div class="st-modes" role="tablist" aria-label="Tipo de arte">
        <button type="button" role="tab" data-s="mode" data-art="stories" aria-selected="true">
          <b>Stories em lote</b><small>uma arte por foto</small>
        </button>
        <button type="button" role="tab" data-s="mode" data-art="catalog" aria-selected="false">
          <b>Tabela de preços (2 a 9)</b><small>você escolhe quantos itens</small>
        </button>
        <button type="button" role="tab" data-s="mode" data-art="mass" aria-selected="false">
          <b>Gerar em massa</b><small>várias artes com IA</small>
        </button>
      </div>

      <div id="st-batch">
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
              </div>

              <details class="st-more">
                <summary>Mais opções</summary>
                <div class="st-fields st-more-body">
                  <label>WhatsApp no rodapé<input data-s="text" data-field="whatsapp" maxlength="24" placeholder="opcional" value="${esc(state.texts.whatsapp)}"></label>
                  <label>Decoração padrão
                    <select data-s="deco-default">
                      <option value="auto">Variada no lote</option>
                      ${DECO_LEVELS.map(d => `<option value="${d.id}">${esc(d.label)}</option>`).join("")}
                    </select>
                  </label>
                  <label>Posição da foto
                    <select data-s="focus-default">
                      <option value="">Centro (padrão)</option>
                      ${FOCUS_OPTIONS.map(f => `<option value="${f.id}">${esc(f.label)}</option>`).join("")}
                    </select>
                  </label>
                </div>
              </details>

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
      </div>

      <div id="st-catalog" hidden>
        <div class="st-layout">
          <div class="st-side">
            <section class="st-card">
              <div class="st-card-head">
                <h3><span class="st-step">1</span> Título do catálogo</h3>
              </div>
              <div class="st-fields">
                <label class="st-full">Título<input data-cat="title" maxlength="70" placeholder="Nosso cardápio de bolos" value="${esc(catalog.title)}"></label>
                <label class="st-full">Subtítulo<input data-cat="subtitle" maxlength="100" placeholder="Opcional" value="${esc(catalog.subtitle)}"></label>
              </div>
              <div class="st-card-head st-gap"><h3><span class="st-step">2</span> Tema</h3></div>
              <div class="st-themes" id="st-cat-themes"></div>
              <div class="st-card-head st-gap"><h3>Estilo</h3></div>
              <div class="st-chips" id="st-cat-styles"></div>
              <div class="st-card-head st-gap"><h3>Formato da tabela</h3></div>
              <div class="st-chips" id="st-cat-formats"></div>
              <div class="st-card-head st-gap"><h3>Quantos itens?</h3></div>
              <div class="st-chips st-counts" id="st-cat-counts"></div>
            </section>

            <section class="st-card">
              <div class="st-card-head">
                <h3><span class="st-step">3</span> Bolos do catálogo</h3>
                <span class="st-pill" id="st-cat-count">0 de 9</span>
              </div>
              <p class="st-hint">Até 9 bolos, cada um com foto, nome, preço e link de encomenda. A grade se adapta quando há menos bolos. Sem preço ou link informado, nada é exibido.</p>
              <div class="st-cat-items" id="st-cat-items"></div>
              <input type="file" id="st-cat-file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" hidden>
              <button type="button" class="st-ghost sm st-cat-add" data-s="cat-add" ${catalog.items.length >= 9 ? "disabled" : ""}>${ICONS.plus} Adicionar bolo</button>
              <div class="st-run">
                <button class="st-generate" data-s="cat-generate">
                  ${ICONS.spark}
                  <span id="st-cat-gen-label">Gerar tabela</span>
                </button>
                <p class="st-run-note">A tabela vira PNG 1080 × 1920 (Story). Os links ficam na versão HTML.</p>
              </div>
            </section>
          </div>

          <section class="st-card st-results">
            <div class="st-results-head">
              <div>
                <h3>Tabela de preços</h3>
                <p id="st-cat-sub">Adicione os bolos e gere a arte do catálogo.</p>
              </div>
              <div class="st-results-actions">
                <button class="st-ghost sm" data-s="cat-download-html" disabled id="st-cat-html">${ICONS.link} Versão com links (HTML)</button>
                <button class="st-ghost sm" data-s="cat-share" disabled id="st-cat-share">${ICONS.download} Salvar / compartilhar</button>
                <button class="st-primary sm" data-s="cat-download-png" disabled id="st-cat-png">${ICONS.download} Baixar PNG</button>
              </div>
            </div>

            <div class="st-cat-empty" id="st-cat-empty">
              <div class="st-cat-ghost" aria-hidden="true">
                <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
              </div>
              <b>Sua tabela aparece aqui</b>
              <span>Escolha de 2 a 9 itens, um formato e um tema. A arte se ajusta sozinha.</span>
            </div>

            <div class="st-cat-preview" id="st-cat-preview" hidden>
              <img id="st-cat-img" alt="Prévia da tabela de bolos">
              <div class="st-cat-preview-meta">
                <span id="st-cat-info"></span>
                <button class="st-link" data-s="cat-regen">Gerar novamente</button>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div id="st-mass" hidden>
        <div class="st-layout">
          <div class="st-side">
            <section class="st-card">
              <div class="st-card-head">
                <h3><span class="st-step">1</span> Produtos</h3>
                <span class="st-pill" id="st-mass-count">0 selecionado(s)</span>
              </div>
              <p class="st-hint">Escolha o que entra nas artes: os produtos cadastrados no painel e as fotos que já estão no lote. O produto é sempre a sua foto real.</p>
              <div class="st-mass-products" id="st-mass-products"></div>
              <div class="st-thumbs-foot">
                <button class="st-link" data-s="mass-refresh">Atualizar lista</button>
                <span class="st-mass-lib" id="st-mass-lib"></span>
              </div>
            </section>

            <section class="st-card">
              <div class="st-card-head"><h3><span class="st-step">2</span> Quantidade e recado</h3></div>
              <div class="st-fields">
                <label>Artes por produto
                  <input type="number" id="st-mass-qty" min="1" max="6" step="1" value="3" inputmode="numeric">
                </label>
                <label>Preço <span class="st-optional">opcional</span>
                  <input data-mass="price" data-price inputmode="decimal" maxlength="24" placeholder="Sem preço">
                </label>
                <label class="st-full">Informações que devem aparecer
                  <textarea data-mass="info" maxlength="200" rows="3" placeholder="Ex.: Encomendas até 20/12 · Retirada no dia 24"></textarea>
                </label>
              </div>

              <div class="st-card-head st-gap"><h3><span class="st-step">3</span> Formato</h3></div>
              <div class="st-chips" id="st-mass-formats"></div>

              <div class="st-card-head st-gap"><h3><span class="st-step">4</span> Objetivo</h3></div>
              <div class="st-chips" id="st-mass-objectives"></div>

              <div class="st-card-head st-gap"><h3><span class="st-step">5</span> Tema visual</h3></div>
              <select class="st-mass-select" data-mass="theme" id="st-mass-theme"></select>
              <label class="st-check st-mass-contact"><input type="checkbox" data-mass="contact" checked> Incluir Instagram e WhatsApp no rodapé</label>

              <div class="st-card-head st-gap"><h3>Modelo da IA <span class="st-optional">avançado</span></h3></div>
              <label class="st-mass-model">Modelo do Gemini
                <input class="st-mass-select" id="st-mass-model" list="st-mass-model-list" maxlength="80" autocomplete="off" spellcheck="false" placeholder="Padrão da Vercel">
              </label>
              <datalist id="st-mass-model-list"></datalist>
              <p class="st-hint">Em branco usa o modelo padrão do servidor. Se der erro de modelo, escreva outro (ex.: <b>gemini-3.8-flash</b>) e gere de novo.</p>

              <div class="st-run">
                <button class="st-generate" data-s="mass-generate" id="st-mass-btn" disabled>
                  ${ICONS.spark}
                  <span id="st-mass-btn-label">Gerar em massa</span>
                </button>
                <p class="st-run-note" id="st-mass-note">Selecione pelo menos um produto.</p>
              </div>
            </section>
          </div>

          <section class="st-card st-results">
            <div class="st-results-head">
              <div>
                <h3>Artes geradas</h3>
                <p id="st-mass-sub">Cada arte é uma composição própria, feita pela IA com a sua foto.</p>
              </div>
              <div class="st-results-actions">
                <button class="st-ghost sm" data-s="mass-zip" id="st-mass-zip" disabled>${ICONS.zip} Baixar todas (ZIP)</button>
              </div>
            </div>

            <div class="st-progress" id="st-mass-progress" hidden>
              <div class="st-progress-top">
                <b id="st-mass-p-label">Gerando…</b>
                <span id="st-mass-p-count"></span>
              </div>
              <div class="st-bar"><i id="st-mass-p-bar"></i></div>
              <div class="st-progress-meta">
                <span id="st-mass-p-left"></span>
                <span id="st-mass-p-err"></span>
              </div>
            </div>

            <div class="st-empty" id="st-mass-empty">
              <div class="st-empty-art" aria-hidden="true">
                <span class="st-empty-card a"></span>
                <span class="st-empty-card b"></span>
                <span class="st-empty-card c"></span>
              </div>
              <b>Nenhuma arte em massa ainda</b>
              <span>Escolha os produtos, o formato e o objetivo. A IA monta várias composições diferentes e você edita, regenera e baixa cada uma.</span>
            </div>

            <div class="st-gallery" id="st-mass-gallery"></div>
          </section>
        </div>
      </div>

      <div class="st-modal" id="st-modal" hidden></div>
      <div class="st-lightbox" id="st-lightbox" hidden></div>
      <div class="st-toast" id="st-toast" role="status" aria-live="polite"></div>
    </div>`;

  const el = {
    batch: q("#st-batch"),
    catalog: q("#st-catalog"),
    modes: qa("[data-s=mode]"),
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
    toast: q("#st-toast"),
    catItems: q("#st-cat-items"),
    catFile: q("#st-cat-file"),
    catCount: q("#st-cat-count"),
    catThemes: q("#st-cat-themes"),
    catStyles: q("#st-cat-styles"),
    catFormats: q("#st-cat-formats"),
    catCounts: q("#st-cat-counts"),
    catEmpty: q("#st-cat-empty"),
    catPreview: q("#st-cat-preview"),
    catImg: q("#st-cat-img"),
    catInfo: q("#st-cat-info"),
    catSub: q("#st-cat-sub"),
    catGenLabel: q("#st-cat-gen-label"),
    catPng: q("#st-cat-png"),
    catHtml: q("#st-cat-html"),
    catShare: q("#st-cat-share"),
    catAdd: q("[data-s=cat-add]"),
    mass: q("#st-mass"),
    massProducts: q("#st-mass-products"),
    massCount: q("#st-mass-count"),
    massLib: q("#st-mass-lib"),
    massFormats: q("#st-mass-formats"),
    massObjectives: q("#st-mass-objectives"),
    massTheme: q("#st-mass-theme"),
    massModel: q("#st-mass-model"),
    massModelList: q("#st-mass-model-list"),
    massQty: q("#st-mass-qty"),
    massBtn: q("#st-mass-btn"),
    massBtnLabel: q("#st-mass-btn-label"),
    massNote: q("#st-mass-note"),
    massGallery: q("#st-mass-gallery"),
    massEmpty: q("#st-mass-empty"),
    massSub: q("#st-mass-sub"),
    massProgress: q("#st-mass-progress"),
    massPLabel: q("#st-mass-p-label"),
    massPCount: q("#st-mass-p-count"),
    massPBar: q("#st-mass-p-bar"),
    massPLeft: q("#st-mass-p-left"),
    massPErr: q("#st-mass-p-err"),
    massZip: q("#st-mass-zip")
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

  /* ---------------- upload do lote ---------------- */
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
      const autoLabel = labelFromName(file.name);
      state.items.push({
        id: newId(),
        file,
        name: file.name,
        size: file.size,
        url,
        img,
        label: autoLabel,
        autoLabel,
        status: "fila",
        error: "",
        preview: null,
        blob: null,
        layout: null,
        variant: 0,
        deco: null,
        focus: null,
        overrideTexts: {},
        hiddenTexts: {},
        style: {},
        extras: [],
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
    if (added && state.mass.products.length) loadMassProducts(true);
  }

  function removeItem(item) {
    if (!item || state.generating) return;
    if (item.url) URL.revokeObjectURL(item.url);
    state.items = state.items.filter(it => it.id !== item.id);
    state.items.forEach((it, i) => { it.index = i; });
    renderThumbs();
    renderGallery();
    updateControls();
    if (state.mass.products.length) loadMassProducts(true);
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
    if (state.mass.products.length) loadMassProducts(true);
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
    const layout = it.plan ? it.plan.concept : it.layout != null ? LAYOUTS[it.layout]?.label : "";
    const edited = Object.keys(it.overrideTexts || {}).length || (it.extras || []).length || Object.keys(it.style || {}).length;
    const preview = it.preview
      ? `<img src="${it.preview}" alt="Prévia do story de ${esc(it.name)}" loading="lazy">`
      : `<span class="st-shot-empty">${it.status === "gerando" ? '<i class="st-spin"></i>' : ICONS.spark}</span>`;
    return `<article class="st-item ${it.status}" data-id="${it.id}">
      <button type="button" class="st-shot" data-s="zoom" ${it.preview ? "" : "disabled"}${it.plan ? ` style="aspect-ratio:${it.w || 1080}/${it.h || 1920}"` : ""} aria-label="Ampliar arte de ${esc(it.name)}">
        ${preview}
        <span class="st-status ${st.cls}">${st.label}</span>
        ${layout && it.status === "pronto" ? `<span class="st-tag">${esc(layout)}</span>` : ""}
      </button>
      <div class="st-item-body">
        <p class="st-file" title="${esc(it.name)}">${esc(it.label || it.name)}</p>
        <p class="st-item-note">${it.status === "erro" ? esc(it.error || "Falha ao gerar") : it.status === "pronto" ? (edited ? "Editado · pronto para baixar" : "Arte pronta para publicar") : it.status === "gerando" ? "Compondo a arte…" : "Aguardando geração"}</p>
        <div class="st-item-actions">
          <button class="st-mini" data-s="edit" ${it.status === "pronto" ? "" : "disabled"}>Editar textos</button>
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
    const current = root.querySelector(`${it.plan ? "#st-mass-gallery" : "#st-gallery"} .st-item[data-id="${it.id}"]`);
    if (!current) { renderGallery(); return; }
    const tmp = document.createElement("div");
    tmp.innerHTML = itemCard(it);
    const next = tmp.firstElementChild;
    if (next) current.replaceWith(next);
    updateExport();
  }

  /* ---------------- geração ---------------- */
  function planTexts(it) {
    const out = { kicker: "", title: "", subtitle: "", cta: "", price: "", info: "", extra: "" };
    (it.plan?.texts || []).forEach(t => { if (!out[t.role]) out[t.role] = t.text; });
    return out;
  }

  function effectiveTexts(it) {
    if (it.plan) return planTexts(it);
    const batch = state.batch || { theme: state.theme, objective: state.objective, texts: state.texts };
    const auto = it.auto || { title: "", subtitle: "", cta: "" };
    const ov = it.overrideTexts || {};
    const hidden = it.hiddenTexts || {};
    const pick = (role, fallback) => {
      if (hidden[role]) return "";
      const v = ov[role];
      return v != null && String(v).trim() !== "" ? String(v).trim() : fallback;
    };
    const priceRaw = it.priceOverride != null && String(it.priceOverride).trim() !== ""
      ? it.priceOverride
      : (batch.texts.price || "");
    const price = formatPrice(priceRaw);
    return {
      kicker: hidden.kicker ? "" : pick("kicker", themeById(batch.theme).kicker),
      title: pick("title", it.label || auto.title),
      subtitle: pick("subtitle", auto.subtitle),
      cta: pick("cta", auto.cta),
      price: it.showPrice === false ? "" : price
    };
  }

  function decoFor(it) {
    if (it.deco != null) return it.deco;
    if (state.deco !== "auto") return Number(state.deco);
    return 1 + (hashString(it.name) % 3);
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
      await ensureFonts();
      await ensureLogo();
      const canvas = document.createElement("canvas");
      let info = null;
      let preview = "";

      if (it.plan) {
        // Arte gerada pela IA: composição livre descrita em JSON.
        await ensureAiAssets();
        const plan = applyPlanEdits(it.plan, it);
        info = renderComposition(canvas, {
          plan,
          img: it.img,
          ornaments: state.aiAssets?.ornaments || {},
          logo: state.logo,
          contact: contactFor(),
          palette: themeById(plan.theme).pal
        });
        it.w = info.w;
        it.h = info.h;
        preview = compositionPreview(canvas);
      } else {
        await ensureAssets();
        info = renderStory(canvas, {
          img: it.img,
          themeId: (state.batch || { theme: state.theme }).theme,
          layoutIndex: it.layout ?? pickLayout(it.index, it.variant || 0),
          decoLevel: decoFor(it),
          focus: it.focus || state.focus || "center",
          texts: effectiveTexts(it),
          extras: it.extras || [],
          style: it.style || {},
          label: it.label,
          assets: state.assets,
          logo: state.logo,
          seed: hashString(`${it.name}|${it.layout}|${it.variant}|${state.batch?.theme || state.theme}`),
          contact: contactFor()
        });
        const prev = document.createElement("canvas");
        prev.width = 432;
        prev.height = 768;
        const pctx = prev.getContext("2d");
        pctx.imageSmoothingQuality = "high";
        pctx.drawImage(canvas, 0, 0, prev.width, prev.height);
        preview = prev.toDataURL("image/jpeg", 0.86);
      }

      it.blob = await canvasToBlob(canvas);
      it.preview = preview;
      it.boxes = info?.boxes || [];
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
    updateMassExport();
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
    await renderItem(it);
    if (!el.modal.hidden) refreshEditorPreview(it);
    notify("Nova composição gerada para " + (it.label || it.name) + ".");
  }

  function restoreComposition(it) {
    if (it.plan) {
      it.plan = it.basePlan;
      it.overrideTexts = {};
      it.hiddenTexts = {};
      it.style = {};
      it.extras = [];
      it.priceOverride = null;
      it.showPrice = true;
      renderItem(it).then(() => {
        if (!el.modal.hidden) openEditor(it);
        notify("Composição original da IA restaurada.");
      });
      return;
    }
    it.variant = 0;
    it.layout = pickLayout(it.index, 0);
    it.deco = null;
    it.focus = null;
    it.overrideTexts = {};
    it.hiddenTexts = {};
    it.style = {};
    it.extras = [];
    it.priceOverride = null;
    it.showPrice = true;
    it.label = it.autoLabel || "";
    renderItem(it).then(() => {
      if (!el.modal.hidden) openEditor(it);
      notify("Composição original restaurada.");
    });
  }

  /* ---------------- downloads ---------------- */
  function downloadItem(it) {
    if (!it?.blob) { notify("Arte ainda não está pronta.", true); return; }
    const name = it.plan ? massFilename(it, itemsIndex(it)) : storyFilename(itemsIndex(it) + 1, it.label);
    saveBlob(it.blob, name);
    notify("Baixando " + name);
  }

  function itemsIndex(it) {
    const inBatch = state.items.indexOf(it);
    if (inBatch >= 0) return inBatch;
    return Math.max(0, state.mass.items.indexOf(it));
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

  /* ---------------- editor de textos ---------------- */
  function currentEditItem() {
    return findItem(el.modal.dataset.item);
  }

  function refreshEditorPreview(it) {
    const img = el.modal.querySelector("#st-edit-preview");
    if (img && it.preview) img.src = it.preview;
  }

  const ROLE_LABEL = {
    kicker: "Texto pequeno",
    title: "Título",
    subtitle: "Subtítulo",
    cta: "Chamada",
    price: "Preço",
    info: "Informação",
    extra: "Texto extra"
  };

  // Desenha as alças de arraste sobre a prévia, na posição real de cada texto.
  function layoutHandles(it) {
    const stage = el.modal.querySelector("#st-stage");
    const handles = el.modal.querySelector("#st-handles");
    if (!stage || !handles) return;
    const img = stage.querySelector("img");
    const width = img?.clientWidth || stage.clientWidth;
    if (!width) return;
    const scale = width / (it.w || 1080);
    handles.innerHTML = (it.boxes || []).map((box, i) => {
      const label = box.role.startsWith("extra:") ? "Texto livre" : (ROLE_LABEL[box.role] || box.role);
      return `<button type="button" class="st-handle" data-box-index="${i}" data-role="${esc(box.role)}" tabindex="-1" aria-label="Arrastar ${esc(label)}"
        style="left:${box.x * scale}px;top:${box.y * scale}px;width:${Math.max(30, box.w * scale)}px;height:${Math.max(20, box.h * scale)}px">
        <span>${esc(label)}</span>
      </button>`;
    }).join("");
  }

  // Arrastar como no Canva: segura o texto na prévia e move na horizontal/vertical.
  function bindStageDrag(it) {
    if (modalCtrl) modalCtrl.abort();
    modalCtrl = new AbortController();
    const { signal } = modalCtrl;
    const stage = el.modal.querySelector("#st-stage");
    if (!stage) return;
    const img = stage.querySelector("img");
    img?.addEventListener("load", () => layoutHandles(it), { signal });
    if (img?.complete) layoutHandles(it);
    window.addEventListener("resize", () => layoutHandles(it), { signal });

    let drag = null;
    stage.addEventListener("pointerdown", e => {
      const handle = e.target.closest(".st-handle");
      if (!handle) return;
      const box = (it.boxes || [])[Number(handle.dataset.boxIndex)];
      if (!box) return;
      e.preventDefault();
      handle.setPointerCapture?.(e.pointerId);
      const rect = img.getBoundingClientRect();
      drag = {
        handle, role: box.role, scale: rect.width / (it.w || 1080),
        startX: e.clientX, startY: e.clientY, dx: 0, dy: 0,
        left: parseFloat(handle.style.left), top: parseFloat(handle.style.top)
      };
      handle.classList.add("dragging");
    }, { signal });

    stage.addEventListener("pointermove", e => {
      if (!drag) return;
      drag.dx = e.clientX - drag.startX;
      drag.dy = e.clientY - drag.startY;
      drag.handle.style.left = `${drag.left + drag.dx}px`;
      drag.handle.style.top = `${drag.top + drag.dy}px`;
    }, { signal });

    const finish = () => {
      if (!drag) return;
      const d = drag;
      drag = null;
      d.handle.classList.remove("dragging");
      if (Math.abs(d.dx) < 2 && Math.abs(d.dy) < 2) return;
      const cdx = d.dx / d.scale;
      const cdy = d.dy / d.scale;
      if (d.role.startsWith("extra:")) {
        const id = d.role.slice(6);
        const extra = (it.extras || []).find(x => x.id === id);
        if (!extra) return;
        const spanX = SAFE.right - SAFE.left;
        const spanY = SAFE.bottom - SAFE.top;
        extra.x = Math.min(1, Math.max(0, (Number(extra.x) || 0.5) + cdx / spanX));
        extra.y = Math.min(1, Math.max(0, (Number(extra.y) || 0.5) + cdy / spanY));
      } else {
        const st = { ...(it.style?.[d.role] || {}) };
        const limX = (it.w || 1080) / 2;
        const limY = (it.h || 1920) / 2;
        st.dx = Math.round(Math.max(-limX, Math.min(limX, (Number(st.dx) || 0) + cdx)));
        st.dy = Math.round(Math.max(-limY, Math.min(limY, (Number(st.dy) || 0) + cdy)));
        it.style = { ...(it.style || {}), [d.role]: st };
      }
      scheduleEditor();
    };
    stage.addEventListener("pointerup", finish, { signal });
    stage.addEventListener("pointercancel", finish, { signal });
  }

  function themePalette() {
    return themeById(state.batch?.theme || state.theme).pal;
  }

  function roleStyle(it, role) {
    return (it.style && it.style[role]) || {};
  }

  function styleControls(it, role) {
    const st = roleStyle(it, role);
    const scale = Math.round((st.scale || 1) * 100);
    const dy = Number(st.dy) || 0;
    return `<div class="st-style">
      <label class="st-range"><span>Tamanho</span>
        <input type="range" min="70" max="145" step="5" value="${scale}" data-style-role="${role}" data-style-key="scale">
        <output>${scale}%</output>
      </label>
      <div class="st-align" role="group" aria-label="Alinhamento do texto">
        ${["auto", "left", "center", "right"].map(a => `<button type="button" class="${(st.align || "auto") === a ? "on" : ""}" data-s="align" data-role="${role}" data-align="${a}" aria-pressed="${(st.align || "auto") === a}">${ALIGN_LABEL[a]}</button>`).join("")}
      </div>
      <div class="st-style-line">
        <label class="st-color"><span>Cor</span>
          <input type="color" value="${st.color || themePalette().ink}" data-style-role="${role}" data-style-key="color">
          <button type="button" class="st-link" data-s="style-auto" data-role="${role}" data-key="color" title="Usar a cor do layout">auto</button>
        </label>
        <label class="st-range sm"><span>Subir/descer</span>
          <input type="range" min="-180" max="180" step="10" value="${dy}" data-style-role="${role}" data-style-key="dy">
          <output>${dy}</output>
        </label>
      </div>
    </div>`;
  }

  function roleGroup(it, role, label, { multiline = false, max = 120, current = "" } = {}) {
    const hidden = !!(it.hiddenTexts || {})[role];
    const raw = it.overrideTexts?.[role] ?? "";
    // mostra o texto que está na arte (automático ou editado) para facilitar a correção
    const value = esc(String(raw).trim() !== "" ? raw : current);
    const input = multiline
      ? `<textarea data-edit="${role}" rows="2" maxlength="${max}">${value}</textarea>`
      : `<input data-edit="${role}" maxlength="${max}" value="${value}">`;
    return `<section class="st-edit-group${hidden ? " is-off" : ""}" data-role-group="${role}">
      <div class="st-edit-head">
        <b>${esc(label)}</b>
        <label class="st-check"><input type="checkbox" data-toggle="${role}" ${hidden ? "" : "checked"}> Mostrar</label>
      </div>
      ${input}
      ${styleControls(it, role)}
    </section>`;
  }

  function extrasEditor(it) {
    const extras = it.extras || [];
    return `<section class="st-edit-group">
      <div class="st-edit-head">
        <b>Textos livres</b>
        <button type="button" class="st-mini" data-s="extra-add">+ Adicionar</button>
      </div>
      <p class="st-hint">Servem para assinaturas, avisos e informações extras. Você escolhe o tamanho, a cor, o alinhamento e a posição.</p>
      ${extras.map((x, i) => `<div class="st-extra" data-extra-id="${x.id}">
        <div class="st-edit-head"><b>Texto ${i + 1}</b><button type="button" class="st-link danger" data-s="extra-remove" data-extra-id="${x.id}">Remover</button></div>
        <input data-extra-id="${x.id}" data-extra-field="text" maxlength="160" placeholder="Ex.: Feito no dia, sob encomenda" value="${esc(x.text || "")}">
        <div class="st-style-line">
          <label class="st-range sm"><span>Tamanho</span>
            <input type="range" min="16" max="110" step="2" value="${Number(x.size) || 44}" data-extra-id="${x.id}" data-extra-field="size">
            <output>${Number(x.size) || 44}</output>
          </label>
          <label class="st-color"><span>Cor</span>
            <input type="color" value="${x.color || themePalette().ink}" data-extra-id="${x.id}" data-extra-field="color">
            <button type="button" class="st-link" data-s="extra-color-auto" data-extra-id="${x.id}">auto</button>
          </label>
        </div>
        <div class="st-style-line">
          <div class="st-align" role="group" aria-label="Alinhamento do texto livre">
            ${["left", "center", "right"].map(a => `<button type="button" class="${(x.align || "left") === a ? "on" : ""}" data-s="extra-align" data-extra-id="${x.id}" data-align="${a}">${ALIGN_LABEL[a]}</button>`).join("")}
          </div>
          <div class="st-pos" role="group" aria-label="Posição do texto livre">
            ${[0, 1, 2].map(row => [0, 1, 2].map(col => {
              const nx = [0.06, 0.5, 0.94][col];
              const ny = [0.06, 0.5, 0.9][row];
              const on = Math.abs((Number(x.x) || 0.5) - nx) < 0.01 && Math.abs((Number(x.y) || 0.5) - ny) < 0.01;
              return `<button type="button" class="${on ? "on" : ""}" data-s="extra-pos" data-extra-id="${x.id}" data-x="${nx}" data-y="${ny}" aria-label="Posição ${row + 1},${col + 1}"></button>`;
            }).join("")).join("")}
          </div>
        </div>
      </div>`).join("")}
    </section>`;
  }

  function openEditor(it) {
    if (!it || it.status !== "pronto") return;
    const t = effectiveTexts(it);
    const planPrice = it.plan?.texts?.find(x => x.role === "price")?.text || "";
    const priceRaw = it.priceOverride != null ? it.priceOverride : (planPrice || (state.batch || state).texts.price || "");
    const layoutValue = it.layout == null ? "" : String(it.layout);
    const decoValue = it.deco == null ? "" : String(it.deco);
    el.modal.innerHTML = `
      <div class="st-modal-backdrop" data-s="close-modal"></div>
      <div class="st-modal-card st-modal-wide" role="dialog" aria-modal="true" aria-label="Editar story">
        <div class="st-modal-head">
          <div>
            <h3>Editar ${it.plan ? "arte" : "story"}</h3>
            <p>${esc(it.label || it.name)}${it.plan ? " · composição da IA" : ""} · as mudanças aparecem na prévia e no PNG</p>
          </div>
          <button class="st-icon-btn" data-s="close-modal" aria-label="Fechar">✕</button>
        </div>
        <div class="st-modal-body">
          <div class="st-modal-view">
            <div class="st-stage" id="st-stage" style="aspect-ratio:${it.w || 1080}/${it.h || 1920};max-width:calc(52vh * ${it.w || 1080} / ${it.h || 1920})">
              <img id="st-edit-preview" src="${it.preview || ""}" alt="Prévia ampliada do story">
              <div class="st-handles" id="st-handles"></div>
            </div>
            <p class="st-modal-view-note">Arraste qualquer texto na prévia para posicionar — como no Canva. O download usa esta composição.</p>
          </div>
          <div class="st-modal-fields">
            <label>Nome do produto <span class="st-optional">vai no arquivo</span>
              <input data-edit="label" maxlength="70" placeholder="Automático pelo nome da foto" value="${esc(it.label || "")}">
            </label>

            ${roleGroup(it, "kicker", "Texto pequeno (acima do título)", { max: 48, current: t.kicker })}
            ${roleGroup(it, "title", "Título", { multiline: true, max: 90, current: t.title })}
            ${roleGroup(it, "subtitle", "Subtítulo", { multiline: true, max: 120, current: t.subtitle })}
            ${roleGroup(it, "cta", "Chamada para ação", { max: 40, current: t.cta })}
            ${it.plan && t.info ? roleGroup(it, "info", "Informação extra", { multiline: true, max: 160, current: t.info }) : ""}
            ${it.plan && t.extra ? roleGroup(it, "extra", "Texto extra", { multiline: true, max: 160, current: t.extra }) : ""}

            <section class="st-edit-group">
              <div class="st-edit-head">
                <b>Preço</b>
                <label class="st-check"><input type="checkbox" data-edit="showPrice" ${it.showPrice === false ? "" : "checked"}> Mostrar</label>
              </div>
              <input data-edit="price" data-price inputmode="decimal" maxlength="24" value="${esc(priceRaw)}" placeholder="Sem preço">
            </section>

            ${extrasEditor(it)}

            <details class="st-more st-edit-advanced"${it.plan ? " hidden" : ""}>
              <summary>Layout e composição</summary>
              <div class="st-more-body">
                <label>Layout
                  <select data-edit="layout">
                    <option value="">Automático do lote</option>
                    ${LAYOUTS.map((l, i) => `<option value="${i}"${layoutValue === String(i) ? " selected" : ""}>${esc(l.label)}</option>`).join("")}
                  </select>
                </label>
                <div class="st-fields">
                  <label>Decoração
                    <select data-edit="deco">
                      <option value="">Variada</option>
                      ${DECO_LEVELS.map(d => `<option value="${d.id}"${decoValue === String(d.id) ? " selected" : ""}>${esc(d.label)}</option>`).join("")}
                    </select>
                  </label>
                  <label>Posição da imagem
                    <select data-edit="focus">
                      <option value="">Centro (padrão)</option>
                      ${FOCUS_OPTIONS.map(f => `<option value="${f.id}"${it.focus === f.id ? " selected" : ""}>${esc(f.label)}</option>`).join("")}
                    </select>
                  </label>
                </div>
              </div>
            </details>

            <p class="st-hint">Deixe um campo vazio para voltar ao texto automático. Para tirar um texto da arte, desmarque “Mostrar”.</p>
            <div class="st-modal-actions">
              <button class="st-ghost sm" data-s="restore">Voltar ao layout original</button>
              <div class="st-modal-actions-r">
                <button class="st-ghost sm" data-s="dl">${ICONS.download} Baixar PNG</button>
                <button class="st-primary sm" data-s="close-modal">Concluir</button>
              </div>
            </div>
          </div>
        </div>
      </div>`;
    el.modal.hidden = false;
    el.modal.dataset.item = it.id;
    bindStageDrag(it);
  }

  const scheduleEditor = debounce(async () => {
    const it = currentEditItem();
    if (!it) return;
    await renderItem(it, { quiet: true });
    refreshEditorPreview(it);
    layoutHandles(it);
  }, 220);

  function applyEditorValue(target) {
    const it = currentEditItem();
    if (!it) return false;

    if (target.dataset.edit) {
      const key = target.dataset.edit;
      if (key === "price") it.priceOverride = target.value;
      else if (key === "showPrice") it.showPrice = target.checked;
      else if (key === "layout") it.layout = target.value === "" ? pickLayout(it.index, it.variant || 0) : Number(target.value);
      else if (key === "deco") it.deco = target.value === "" ? null : Number(target.value);
      else if (key === "focus") it.focus = target.value === "" ? null : target.value;
      else if (key === "label") it.label = target.value;
      else it.overrideTexts = { ...it.overrideTexts, [key]: target.value };
      return true;
    }

    if (target.dataset.toggle) {
      const role = target.dataset.toggle;
      it.hiddenTexts = { ...it.hiddenTexts, [role]: !target.checked };
      const group = target.closest("[data-role-group]");
      if (group) group.classList.toggle("is-off", !target.checked);
      return true;
    }

    if (target.dataset.styleRole) {
      const role = target.dataset.styleRole;
      const key = target.dataset.styleKey;
      const st = { ...(it.style?.[role] || {}) };
      if (key === "color" && target.value === "#000000") st.color = "#000000";
      else if (key === "color") st.color = target.value;
      else if (key === "scale") st.scale = Number(target.value) / 100;
      else if (key === "dy") st.dy = Number(target.value);
      it.style = { ...(it.style || {}), [role]: st };
      return true;
    }

    if (target.dataset.extraId && target.dataset.extraField) {
      const extra = (it.extras || []).find(x => x.id === target.dataset.extraId);
      if (!extra) return false;
      const key = target.dataset.extraField;
      if (key === "size") extra.size = Number(target.value);
      else extra[key] = target.value;
      return true;
    }

    return false;
  }

  function closeModal() {
    if (modalCtrl) { modalCtrl.abort(); modalCtrl = null; }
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
          <span title="${esc(it.name)}">${esc(it.label || it.name)}</span>
          <div>
            <button class="st-ghost sm" data-s="close-modal">Fechar</button>
            <button class="st-ghost sm" data-s="edit">${ICONS.spark} Editar textos</button>
            <button class="st-primary sm" data-s="dl-lightbox">${ICONS.download} Baixar PNG</button>
          </div>
        </div>
      </div>`;
    el.lightbox.hidden = false;
    el.lightbox.dataset.current = it.id;
  }

  /* ---------------- catálogo de bolos ---------------- */
  function renderCatalogThemes() {
    el.catThemes.innerHTML = THEMES.map(t => `
      <button type="button" class="st-theme${catalog.theme === t.id ? " on" : ""}" data-s="cat-theme" data-value="${t.id}" aria-pressed="${catalog.theme === t.id}">
        <span class="st-swatches">${t.swatch.map(c => `<i style="background:${c}"></i>`).join("")}</span>
        <b>${esc(t.label)}</b>
      </button>`).join("");
    el.catStyles.innerHTML = CATALOG_STYLES.map(s => `
      <button type="button" class="st-chip${catalog.style === s.id ? " on" : ""}" data-s="cat-style" data-value="${s.id}" aria-pressed="${catalog.style === s.id}">${esc(s.label)}</button>`).join("");
    el.catFormats.innerHTML = CATALOG_FORMATS.map(f => `
      <button type="button" class="st-chip${catalog.format === f.id ? " on" : ""}" data-s="cat-format" data-value="${f.id}" aria-pressed="${catalog.format === f.id}">${esc(f.label)}</button>`).join("");
    el.catCounts.innerHTML = [2, 3, 4, 5, 6, 7, 8, 9].map(n => `
      <button type="button" class="st-chip${catalog.items.length === n ? " on" : ""}" data-s="cat-count" data-value="${n}" aria-pressed="${catalog.items.length === n}">${n} itens</button>`).join("");
  }

  function catItemCard(it, i) {
    return `<article class="st-cat-item" data-cat-id="${it.id}">
      <button type="button" class="st-cat-photo" data-s="cat-pick" data-cat-id="${it.id}" aria-label="Escolher foto do bolo ${i + 1}">
        ${it.url ? `<img src="${it.url}" alt="">` : `<span>${ICONS.image}<small>Foto</small></span>`}
      </button>
      <div class="st-cat-fields">
        <input data-cat-id="${it.id}" data-cat-field="name" maxlength="60" placeholder="Nome do bolo" value="${esc(it.name)}">
        <div class="st-cat-row">
          <input data-cat-id="${it.id}" data-cat-field="price" data-price inputmode="decimal" maxlength="24" placeholder="Preço (opcional)" value="${esc(it.price)}">
          <input data-cat-id="${it.id}" data-cat-field="link" inputmode="url" maxlength="300" placeholder="Link de encomenda (opcional)" value="${esc(it.link)}">
        </div>
      </div>
      <button type="button" class="st-cat-x" data-s="cat-remove" data-cat-id="${it.id}" aria-label="Remover bolo ${i + 1}">✕</button>
    </article>`;
  }

  function renderCatalogItems() {
    el.catItems.innerHTML = catalog.items.map(catItemCard).join("");
    if (el.catCounts) el.catCounts.querySelectorAll("[data-value]").forEach(b => { const on = Number(b.dataset.value) === catalog.items.length; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
    el.catCount.textContent = `${catalog.items.length} de 9`;
    el.catAdd.disabled = catalog.items.length >= 9;
    el.catSub.textContent = catalog.items.length
      ? `${catalog.items.length} bolo(s) no catálogo · ${catalog.items.filter(i => i.name.trim() || i.img).length} preenchido(s)`
      : "Adicione os bolos e gere a arte do catálogo.";
  }

  function scheduleCatalog() {
    if (!catalog.blob) return;
    clearTimeout(catalogTimer);
    catalogTimer = setTimeout(() => generateCatalog(true), 450);
  }

  function setCatalogCount(n) {
    n = Math.max(2, Math.min(9, n || 2));
    while (catalog.items.length < n) {
      catalog.items.push({ id: newId(), img: null, url: "", name: "", price: "", link: "" });
    }
    while (catalog.items.length > n) {
      let idx = -1;
      for (let i = catalog.items.length - 1; i >= 0; i--) {
        const it = catalog.items[i];
        if (!it.img && !it.name.trim() && !it.price) { idx = i; break; }
      }
      if (idx < 0) idx = catalog.items.length - 1;
      const [gone] = catalog.items.splice(idx, 1);
      if (gone?.url) URL.revokeObjectURL(gone.url);
    }
    renderCatalogThemes();
    renderCatalogItems();
    scheduleCatalog();
  }

  function addCatalogItem() {
    if (catalog.items.length >= 9) { notify("O catálogo aceita até 9 bolos.", true); return; }
    catalog.items.push({ id: newId(), img: null, url: "", name: "", price: "", link: "" });
    renderCatalogItems();
    scheduleCatalog();
    const last = el.catItems.querySelector(".st-cat-item:last-child input");
    if (last) last.focus();
  }

  function removeCatalogItem(id) {
    const it = catalog.items.find(i => i.id === id);
    if (it?.url) URL.revokeObjectURL(it.url);
    catalog.items = catalog.items.filter(i => i.id !== id);
    renderCatalogItems();
    scheduleCatalog();
  }

  async function pickCatalogPhoto(id, file) {
    const it = catalog.items.find(i => i.id === id);
    if (!it || !file) return;
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
      notify("Formato não suportado. Use JPG, PNG ou WEBP.", true);
      return;
    }
    try {
      const url = URL.createObjectURL(file);
      const img = await loadImage(url);
      if (it.url) URL.revokeObjectURL(it.url);
      it.url = url;
      it.img = img;
      delete it.preview;
      renderCatalogItems();
      scheduleCatalog();
    } catch (e) {
      notify("Não foi possível ler essa foto.", true);
    }
  }

  async function generateCatalog(silent = false) {
    if (catalog.generating) { catalog.queued = true; return; }
    const list = catalog.items.filter(i => i.img || i.name.trim());
    if (!list.length) {
      if (!silent) notify("Adicione pelo menos um bolo com foto ou nome.", true);
      return;
    }
    catalog.generating = true;
    el.catGenLabel.textContent = "Gerando…";
    try {
      await ensureAssets();
      await ensureFonts();
      await ensureLogo();
      const canvas = document.createElement("canvas");
      const result = renderCatalog(canvas, {
        items: list.map(i => ({
          img: i.img,
          name: i.name.trim(),
          price: formatPrice(i.price),
          focus: "center"
        })),
        title: catalog.title,
        subtitle: catalog.subtitle,
        themeId: catalog.theme,
        styleId: catalog.style,
        formatId: catalog.format,
        assets: state.assets,
        logo: state.logo,
        seed: hashString(`${catalog.title}|${catalog.style}|${catalog.format}|${catalog.theme}|${list.length}`),
        contact: { handle: state.business.instagram || "", whatsapp: state.business.whatsappLabel || "" }
      });
      catalog.blob = await canvasToBlob(canvas);
      const prev = document.createElement("canvas");
      prev.width = 432;
      prev.height = 768;
      const pctx = prev.getContext("2d");
      pctx.imageSmoothingQuality = "high";
      pctx.drawImage(canvas, 0, 0, prev.width, prev.height);
      catalog.preview = prev.toDataURL("image/jpeg", 0.88);
      canvas.width = 0;
      canvas.height = 0;

      el.catImg.src = catalog.preview;
      el.catPreview.hidden = false;
      el.catEmpty.hidden = true;
      el.catPng.disabled = false;
      el.catHtml.disabled = false;
      if (el.catShare) el.catShare.disabled = false;
      el.catInfo.textContent = `${list.length} item(ns) · ${CATALOG_FORMATS.find(f => f.id === catalog.format)?.label || ""} · ${CATALOG_STYLES.find(s => s.id === catalog.style)?.label || ""}`;
      el.catSub.textContent = `Pronto: ${list.length} bolo(s) na tabela.`;
      if (!silent) notify("Tabela de bolos gerada.");
    } catch (e) {
      notify("Não foi possível gerar a tabela: " + (e?.message || e), true);
    } finally {
      catalog.generating = false;
      el.catGenLabel.textContent = "Gerar tabela";
      if (catalog.queued) { catalog.queued = false; generateCatalog(true); }
    }
  }

  function inAppOrIos() {
    const ua = navigator.userAgent || "";
    return /iPhone|iPad|iPod|FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/i.test(ua);
  }

  // Plano B: se o navegador não baixa (iOS / navegador do Instagram), mostra a imagem para salvar.
  function showSaveFallback(blob, filename) {
    const old = document.getElementById("st-save-fallback");
    if (old) old.remove();
    const url = URL.createObjectURL(blob);
    const box = document.createElement("div");
    box.id = "st-save-fallback";
    box.className = "st-save-fallback";
    box.innerHTML = `<div class="st-save-card">
      <p><b>Salve a imagem</b><br>Toque e segure na imagem e escolha “Salvar na galeria”.</p>
      <img src="${url}" alt="Tabela de preços pronta">
      <div class="st-save-actions">
        <a class="st-primary sm" href="${url}" download="${filename}">Baixar arquivo</a>
        <button type="button" class="st-ghost sm" data-close>Fechar</button>
      </div></div>`;
    box.addEventListener("click", e => {
      if (e.target === box || e.target.closest("[data-close]")) { box.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); }
    });
    document.body.appendChild(box);
  }

  function downloadCatalogPng() {
    if (!catalog.blob) { notify("Gere a tabela antes de baixar.", true); return; }
    const name = catalogFilename("png");
    if (inAppOrIos()) { showSaveFallback(catalog.blob, name); return; }
    saveBlob(catalog.blob, name);
    notify("Baixando " + name);
  }

  async function shareCatalog() {
    if (!catalog.blob) { notify("Gere a tabela primeiro.", true); return; }
    const name = catalogFilename("png");
    try {
      const file = new File([catalog.blob], name, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: catalog.title || "Tabela de preços" });
        return;
      }
    } catch (e) {
      if (e && e.name === "AbortError") return;
    }
    showSaveFallback(catalog.blob, name);
  }

  function imageToDataUrl(img, max = 640) {
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const scale = Math.min(1, max / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * scale));
    c.height = Math.max(1, Math.round(h * scale));
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.82);
  }

  function downloadCatalogHtml() {
    if (!catalog.blob) { notify("Gere a tabela antes de baixar o catálogo.", true); return; }
    const list = catalog.items.filter(i => i.img || i.name.trim());
    const html = buildCatalogHtml({
      title: catalog.title,
      subtitle: catalog.subtitle,
      themeId: catalog.theme,
      business: state.business,
      items: list.map(i => ({
        name: i.name.trim(),
        price: formatPrice(i.price),
        link: safeLink(i.link),
        img: i.img ? imageToDataUrl(i.img) : ""
      }))
    });
    saveBlob(new Blob([html], { type: "text/html;charset=utf-8" }), catalogFilename("html"));
    notify("Catálogo com links gerado. Abra o arquivo no navegador ou hospede-o.");
  }

  /* ---------------- gerar em massa (Gemini) ---------------- */
  const MASS_FORMATS = [
    { id: "story", label: "Story 9:16" },
    { id: "post", label: "Post 1:1" },
    { id: "promo", label: "Post 4:5" }
  ];
  const MASS_LIMIT = 18;
  const MODEL_KEY = "md.studio.model";
  const SUGGESTED_MODELS = [
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-4-argon"
  ];

  function storeMassModel(value) {
    state.mass.model = value;
    try {
      if (value) localStorage.setItem(MODEL_KEY, value);
      else localStorage.removeItem(MODEL_KEY);
    } catch (e) { /* navegador sem localStorage */ }
  }

  function renderMassModels() {
    if (!el.massModelList) return;
    const list = state.mass.api?.models?.length ? state.mass.api.models : SUGGESTED_MODELS;
    el.massModelList.innerHTML = list.map(m => `<option value="${esc(m)}"></option>`).join("");
  }

  const massSelectedProducts = () => {
    const ids = new Set(state.mass.selected);
    return state.mass.products.filter(p => ids.has(p.id));
  };

  function findItem(id) {
    return state.items.find(i => i.id === id) || state.mass.items.find(i => i.id === id) || null;
  }

  async function ensureAiAssets() {
    if (state.aiAssets) return state.aiAssets;
    const manifest = await loadAssetManifest();
    state.assetManifest = manifest;
    const ornaments = await loadAssetCategory(manifest, "ornaments");
    const elements = await loadAssetCategory(manifest, "elements");
    const byId = { ...elements.byId };
    ornaments.list.forEach(a => { byId[a.id] = a; });
    state.aiAssets = { ornaments: byId, ornamentsList: ornaments.list, elements, manifest };
    if (el.massLib) {
      const n = ornaments.list.length + elements.list.length;
      el.massLib.textContent = n
        ? `${n} elemento(s) gráfico(s) do projeto`
        : "Sem elementos gráficos em assets/ — a IA usa cor e tipografia";
    }
    return state.aiAssets;
  }

  async function checkMassApi() {
    if (state.mass.api) return state.mass.api;
    try {
      const res = await fetch("../api/gemini", { headers: { Accept: "application/json" }, cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      state.mass.api = {
        ok: res.ok,
        configured: res.ok && !!data.configured,
        model: res.ok ? String(data.model || "") : "",
        models: res.ok && Array.isArray(data.models) ? data.models.filter(m => typeof m === "string") : [],
        message: res.ok
          ? (data.configured ? "" : "Falta configurar GEMINI_API_KEY na Vercel para usar a IA.")
          : "A geração com IA só funciona no site publicado na Vercel (aqui o /api não responde)."
      };
      renderMassModels();
    } catch (e) {
      state.mass.api = {
        ok: false,
        configured: false,
        message: "A geração com IA só funciona no site publicado na Vercel. Publique o projeto para liberar o botão."
      };
    }
    return state.mass.api;
  }

  function productImageSrc(p) {
    if (!p) return "";
    if (p.kind === "upload") return p.src || "";
    const raw = String(p.src || "");
    if (!raw) return "";
    if (/^(https?:|data:)/.test(raw)) return raw;
    return "../" + raw.replace(/^\.\//, "");
  }

  async function loadMassProducts(force = false) {
    if (state.mass.products.length && !force) return;
    const catalogProducts = [];
    try {
      const rows = await listSafe("products");
      rows.forEach(p => {
        if (!p || !p.name) return;
        catalogProducts.push({
          id: "cat:" + (p.id || p.name),
          kind: "catalog",
          name: String(p.name),
          description: String(p.description || ""),
          price: p.price ? formatPrice(p.price) : "",
          category: String(p.category || ""),
          src: String(p.image || ""),
          img: null
        });
      });
    } catch (e) { /* sem catálogo: segue só com as fotos do lote */ }

    const uploads = state.items.map(it => ({
      id: "up:" + it.id,
      kind: "upload",
      name: it.label || labelFromName(it.name) || "Foto do lote",
      description: "",
      price: state.texts.price || "",
      category: "Foto do lote",
      src: it.url,
      img: it.img
    }));

    state.mass.products = [...catalogProducts, ...uploads];
    const valid = new Set(state.mass.products.map(p => p.id));
    state.mass.selected = state.mass.selected.filter(id => valid.has(id));
    if (!state.mass.selected.length) {
      state.mass.selected = uploads.length
        ? uploads.map(u => u.id)
        : catalogProducts.slice(0, 3).map(p => p.id);
    }
    renderMassProducts();
    updateMassControls();
  }

  function renderMassProducts() {
    if (!el.massProducts) return;
    if (!state.mass.products.length) {
      el.massProducts.innerHTML = `<p class="st-hint">Nenhum produto encontrado. Cadastre produtos no painel ou adicione fotos em “Stories em lote”.</p>`;
      return;
    }
    el.massProducts.innerHTML = state.mass.products.map(p => {
      const on = state.mass.selected.includes(p.id);
      const src = productImageSrc(p);
      return `<label class="st-mass-prod${on ? " on" : ""}">
        <input type="checkbox" data-s="mass-prod" data-id="${esc(p.id)}" ${on ? "checked" : ""}>
        <span class="st-mass-prod-img">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : ICONS.image}</span>
        <span class="st-mass-prod-name">${esc(p.name)}<small>${esc(p.category || "Catálogo")}</small></span>
      </label>`;
    }).join("");
  }

  function renderMassOptions() {
    if (!el.massFormats) return;
    el.massFormats.innerHTML = MASS_FORMATS.map(f => {
      const on = state.mass.formats.includes(f.id);
      return `<button type="button" class="st-chip${on ? " on" : ""}" data-s="mass-format" data-value="${f.id}" aria-pressed="${on}">${f.label}</button>`;
    }).join("");
    el.massObjectives.innerHTML = OBJECTIVES.map(o => {
      const on = state.mass.objective === o.id;
      return `<button type="button" class="st-chip${on ? " on" : ""}" data-s="mass-objective" data-value="${o.id}" aria-pressed="${on}">${esc(o.label)}</button>`;
    }).join("");
    el.massTheme.innerHTML = `<option value="livre">Livre (a IA escolhe a paleta)</option>` +
      THEMES.map(t => `<option value="${t.id}"${state.mass.theme === t.id ? " selected" : ""}>${esc(t.label)}</option>`).join("");
  }

  function updateMassControls() {
    if (!el.massBtn) return;
    const count = massSelectedProducts().length;
    const total = count * Number(state.mass.quantity || 1);
    el.massCount.textContent = `${count} selecionado${count === 1 ? "" : "s"}`;
    el.massCount.classList.toggle("has", count > 0);
    const api = state.mass.api;
    const overLimit = total > MASS_LIMIT;
    el.massBtn.disabled = state.mass.running || !count || overLimit || !api?.configured;
    el.massBtnLabel.textContent = state.mass.running ? "Gerando…" : `Gerar ${total || ""} arte(s)`;
    if (state.mass.running) {
      el.massNote.textContent = "A IA está criando composições próprias para cada arte.";
    } else if (!count) {
      el.massNote.textContent = "Selecione pelo menos um produto.";
    } else if (overLimit) {
      el.massNote.textContent = `Máximo de ${MASS_LIMIT} artes por vez. Reduza a quantidade ou os produtos.`;
    } else if (api && !api.configured) {
      el.massNote.textContent = api.message;
    } else {
      const formats = state.mass.formats.map(f => MASS_FORMATS.find(x => x.id === f)?.label).join(" + ");
      const model = state.mass.model || api?.model || "";
      el.massNote.textContent = `${total} arte(s) · ${formats || "escolha um formato"} · ${count} produto(s)${model ? ` · ${model}` : ""}`;
    }
  }

  function updateMassProgress(final) {
    if (!el.massProgress) return;
    const total = Math.max(1, state.mass.total || 1);
    const done = Math.min(total, state.mass.done || 0);
    el.massPCount.textContent = `${done} de ${total} arte(s)`;
    el.massPBar.style.width = `${Math.round((done / total) * 100)}%`;
    el.massPLeft.textContent = final
      ? `${state.mass.items.filter(i => i.status === "pronto").length} arte(s) pronta(s)`
      : "Compondo as artes com as suas fotos…";
    el.massPErr.textContent = state.mass.warnings.length ? `${state.mass.warnings.length} aviso(s)` : "";
    el.massPLabel.textContent = final ? "Geração concluída" : "A IA está desenhando…";
  }

  function updateMassExport() {
    const ready = state.mass.items.filter(i => i.status === "pronto" && i.blob).length;
    if (el.massZip) el.massZip.disabled = !ready || state.mass.running;
    if (el.massSub) {
      el.massSub.textContent = ready
        ? `${ready} arte(s) pronta(s) · cada uma com composição própria`
        : "Cada arte é uma composição própria, feita pela IA com a sua foto.";
    }
  }

  function renderMassResults() {
    if (!el.massGallery) return;
    el.massGallery.innerHTML = state.mass.items.map(itemCard).join("");
    el.massEmpty.hidden = state.mass.items.length > 0;
    updateMassExport();
  }

  // A API devolve planos normalizados, mas o cliente não confia nisso:
  // um JSON incompleto não pode gerar texto fora de posição.
  function normalizeIncomingPlan(raw, fallbackFormat) {
    try {
      const ids = Object.keys(state.aiAssets?.ornaments || {});
      return normalizePlan(raw, {
        assets: ids.length ? ids : undefined,
        format: raw?.format || fallbackFormat,
        theme: THEME_HINTS.find(t => t.id === (state.mass.theme || raw?.theme))
      });
    } catch (e) {
      return raw;
    }
  }

  function createMassItem(product, plan, img) {
    return {
      id: newId(),
      name: `${product.name} · ${plan.concept}`,
      label: product.name,
      size: 0,
      url: "",
      img,
      plan,
      basePlan: plan,
      product: { name: product.name, description: product.description, price: product.price, category: product.category },
      status: "gerando",
      error: "",
      preview: null,
      blob: null,
      boxes: [],
      selected: true,
      index: state.mass.items.length,
      variant: 0,
      overrideTexts: {},
      hiddenTexts: {},
      style: {},
      extras: [],
      priceOverride: null,
      showPrice: true
    };
  }

  // Uma requisição por arte (quantity: 1): cada chamada volta bem antes dos
  // 60s da função na Vercel. 504/502/503 ganham uma nova tentativa, porque
  // costumam ser instabilidade momentânea do gateway.
  async function postMass(body) {
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      let res;
      try {
        res = await fetch("../api/gemini", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });
      } catch (e) {
        lastErr = new Error("A conexão caiu durante a geração. Tente novamente.");
        if (attempt === 0) { await new Promise(r => setTimeout(r, 1200)); continue; }
        break;
      }
      const text = await res.text().catch(() => "");
      let data = {};
      try { data = text ? JSON.parse(text) : {}; } catch (e) { data = {}; }
      if (res.ok) return data;
      const busy = res.status === 502 || res.status === 503 || res.status === 504;
      const message = data.error || (res.status === 504
        ? "O Gemini demorou demais para responder (504). Tente gerar menos artes por vez."
        : `Falha na geração (${res.status}).`);
      lastErr = new Error(message);
      if (!busy || attempt > 0) break;
      await new Promise(r => setTimeout(r, 1200));
    }
    throw lastErr || new Error("Falha na geração.");
  }

  async function runMass() {
    if (state.mass.running) return;
    const products = massSelectedProducts();
    if (!products.length) { notify("Selecione pelo menos um produto.", true); return; }
    const quantity = Math.max(1, Math.min(6, Number(state.mass.quantity) || 1));
    if (products.length * quantity > MASS_LIMIT) {
      notify(`Máximo de ${MASS_LIMIT} artes por vez.`, true);
      return;
    }
    const api = await checkMassApi();
    if (!api.configured) {
      notify(api.message || "A geração com IA não está disponível aqui.", true);
      updateMassControls();
      return;
    }

    // Uma arte por requisição: o progresso e os erros ficam por arte, e
    // nenhuma chamada chega perto do timeout de 60s da função.
    const jobs = [];
    for (const product of products) {
      for (let v = 0; v < quantity; v++) jobs.push({ product, variant: v });
    }

    state.mass.running = true;
    state.mass.warnings = [];
    state.mass.total = jobs.length;
    state.mass.done = 0;
    el.massProgress.hidden = false;
    updateMassProgress(false);
    updateMassControls();
    el.massNote.textContent = "Enviando as informações para a IA…";

    try {
      await ensureAiAssets();
      const assetsPayload = manifestForPrompt(state.assetManifest);
      const business = state.business || DEFAULT_BUSINESS;

      const photos = new Map();
      for (const job of jobs) {
        const product = job.product;
        el.massNote.textContent = `Criando arte ${state.mass.done + 1} de ${jobs.length} — ${product.name}…`;
        let img = product.img;
        if (!img && photos.has(product.id)) img = photos.get(product.id);
        if (!img) {
          const src = productImageSrc(product);
          if (src) img = await loadImage(src).catch(() => null);
          photos.set(product.id, img);
        }
        const photo = img ? imageToDataUrl(img, 640) : null;
        try {
          const data = await postMass({
            product: {
              name: product.name,
              description: product.description,
              price: state.mass.price ? formatPrice(state.mass.price) : (product.price || ""),
              category: product.category
            },
            photo,
            formats: state.mass.formats.length ? state.mass.formats : ["story"],
            quantity: 1,
            objective: state.mass.objective,
            theme: state.mass.theme,
            info: state.mass.info,
            includeContact: state.mass.includeContact,
            business: {
              name: business.name,
              instagram: business.instagram,
              whatsappLabel: business.whatsappLabel,
              about: business.about
            },
            assets: assetsPayload,
            model: state.mass.model || undefined,
            seed: Math.floor(Math.random() * 90000) + 1000
          });
          (data.warnings || []).forEach(w => state.mass.warnings.push(w));
          const rawPlan = Array.isArray(data.arts) ? data.arts[0] : null;
          if (!rawPlan) throw new Error("A IA não devolveu a arte.");
          const plan = normalizeIncomingPlan(rawPlan, state.mass.formats[0] || "story");
          const item = createMassItem(product, plan, img);
          state.mass.items.unshift(item);
          renderMassResults();
          await renderItem(item);
        } catch (e) {
          const suffix = jobs.length > products.length ? ` (arte ${job.variant + 1})` : "";
          state.mass.warnings.push(`${product.name}${suffix}: ${e.message}`);
        }
        state.mass.done++;
        updateMassProgress(false);
      }
    } finally {
      state.mass.running = false;
      el.massProgress.hidden = false;
      state.mass.done = state.mass.total;
      updateMassProgress(true);
      updateMassControls();
      renderMassResults();
    }

    const ok = state.mass.items.filter(i => i.status === "pronto").length;
    if (state.mass.warnings.length) {
      notify(`${ok} arte(s) gerada(s). ${state.mass.warnings[0]}`, true);
    } else {
      notify(`${ok} arte(s) gerada(s) com composições próprias.`);
    }
  }

  async function regenerateMassItem(it) {
    if (!it || !it.plan || state.mass.running) return;
    const api = await checkMassApi();
    if (!api.configured) { notify(api.message || "IA indisponível agora.", true); return; }
    it.status = "gerando";
    it.error = "";
    syncCard(it);
    try {
      await ensureAiAssets();
      const data = await postMass({
        product: it.product || { name: it.label },
        photo: it.img ? imageToDataUrl(it.img, 640) : null,
        formats: [it.plan.format],
        quantity: 1,
        objective: state.mass.objective,
        theme: it.plan.theme || state.mass.theme,
        info: state.mass.info,
        includeContact: state.mass.includeContact,
        business: state.business || DEFAULT_BUSINESS,
        assets: manifestForPrompt(state.assetManifest),
        model: state.mass.model || undefined,
        seed: Math.floor(Math.random() * 90000) + 1000
      });
      const rawPlan = (data.arts || [])[0];
      if (!rawPlan) throw new Error("A IA não devolveu uma nova composição.");
      const plan = normalizeIncomingPlan(rawPlan, it.plan?.format || "story");
      it.plan = plan;
      it.basePlan = plan;
      it.overrideTexts = {};
      it.hiddenTexts = {};
      it.style = {};
      it.extras = [];
      it.priceOverride = null;
      it.showPrice = true;
      await renderItem(it);
      if (!el.modal.hidden) refreshEditorPreview(it);
      notify("Nova composição criada para " + (it.label || it.name) + ".");
    } catch (e) {
      it.status = "erro";
      it.error = e.message;
      syncCard(it);
      notify(e.message, true);
    }
  }

  function massFilename(it, index) {
    const base = slugify(it.label || it.name || "arte") || "arte";
    const fmt = it.plan?.format || "story";
    return `${base}-${fmt}-${String(index + 1).padStart(2, "0")}.png`;
  }

  async function downloadMassZip() {
    const ready = state.mass.items.filter(i => i.status === "pronto" && i.blob);
    if (!ready.length) { notify("Nenhuma arte pronta para exportar.", true); return; }
    if (el.massZip) el.massZip.disabled = true;
    try {
      const files = [];
      for (let i = 0; i < ready.length; i++) {
        const it = ready[i];
        const buffer = await it.blob.arrayBuffer();
        files.push({ name: massFilename(it, i), data: new Uint8Array(buffer) });
      }
      const zip = createZip(files);
      saveBlob(new Blob([zip], { type: "application/zip" }), "mundo-doce-massivo.zip");
      notify(`ZIP com ${files.length} arte(s) gerado.`);
    } catch (e) {
      notify("Não foi possível montar o ZIP: " + (e?.message || e), true);
    } finally {
      updateMassExport();
    }
  }

  /* ---------------- eventos ---------------- */
  const openPicker = () => el.file.click();

  root.addEventListener("click", async e => {
    const trigger = e.target.closest("[data-s]");
    if (!trigger) return;
    const action = trigger.dataset.s;
    const itemEl = trigger.closest(".st-item");
    const item = itemEl ? findItem(itemEl.dataset.id) : null;
    const thumbEl = trigger.closest(".st-thumb");
    const thumbItem = thumbEl ? findItem(thumbEl.dataset.id) : null;

    switch (action) {
      case "pick": openPicker(); break;
      case "pick-folder": el.folder.click(); break;
      case "clear": clearAll(); break;
      case "remove": removeItem(thumbItem); break;
      case "dismiss-invalid": state.invalid = []; renderInvalid(); break;
      case "mode":
        state.mode = trigger.dataset.art;
        el.batch.hidden = state.mode !== "stories";
        el.catalog.hidden = state.mode !== "catalog";
        el.mass.hidden = state.mode !== "mass";
        el.modes.forEach(b => {
          const on = b.dataset.art === state.mode;
          b.classList.toggle("on", on);
          b.setAttribute("aria-selected", String(on));
        });
        if (state.mode === "mass") {
          ensureAiAssets();
          loadMassProducts();
          checkMassApi().then(() => updateMassControls());
        }
        break;
      case "mass-format": {
        const id = trigger.dataset.value;
        const has = state.mass.formats.includes(id);
        if (has && state.mass.formats.length === 1) { notify("Escolha pelo menos um formato.", true); break; }
        state.mass.formats = has ? state.mass.formats.filter(f => f !== id) : [...state.mass.formats, id];
        renderMassOptions();
        updateMassControls();
        break;
      }
      case "mass-objective":
        state.mass.objective = trigger.dataset.value;
        renderMassOptions();
        updateMassControls();
        break;
      case "mass-generate": runMass(); break;
      case "mass-zip": downloadMassZip(); break;
      case "mass-refresh":
        state.mass.api = null;
        state.aiAssets = null;
        el.massLib.textContent = "";
        loadMassProducts(true).then(() => checkMassApi()).then(() => updateMassControls());
        ensureAiAssets();
        break;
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
      case "edit": {
        const target = item || findItem(el.lightbox.dataset.current);
        if (target) { closeModal(); openEditor(target); }
        break;
      }
      case "regen":
        if (item?.plan) regenerateMassItem(item);
        else regenerate(item);
        break;
      case "dl": {
        const target = item || currentEditItem();
        if (target) downloadItem(target);
        break;
      }
      case "restore": {
        const editItem = currentEditItem();
        if (editItem) restoreComposition(editItem);
        break;
      }
      case "close-modal": closeModal(); break;
      case "dl-lightbox": {
        const it = findItem(el.lightbox.dataset.current);
        if (it) downloadItem(it);
        break;
      }
      case "align": {
        const edit = currentEditItem();
        if (!edit) break;
        const role = trigger.dataset.role;
        const st = { ...(edit.style?.[role] || {}) };
        if (trigger.dataset.align === "auto") delete st.align;
        else st.align = trigger.dataset.align;
        edit.style = { ...(edit.style || {}), [role]: st };
        trigger.closest(".st-align").querySelectorAll("button").forEach(b => {
          const on = b === trigger;
          b.classList.toggle("on", on);
          b.setAttribute("aria-pressed", String(on));
        });
        scheduleEditor();
        break;
      }
      case "style-auto": {
        const edit = currentEditItem();
        if (!edit) break;
        const role = trigger.dataset.role;
        const st = { ...(edit.style?.[role] || {}) };
        delete st.color;
        edit.style = { ...(edit.style || {}), [role]: st };
        const row = trigger.closest(".st-style-line") || trigger.closest(".st-style");
        const color = row?.querySelector("input[type=color]");
        if (color) color.value = themePalette().ink;
        scheduleEditor();
        break;
      }
      case "extra-add": {
        const edit = currentEditItem();
        if (!edit) break;
        edit.extras = [...(edit.extras || []), {
          id: newId(), text: "", size: 44, color: "", align: "left", x: 0.5, y: 0.3
        }];
        openEditor(edit);
        break;
      }
      case "extra-remove": {
        const edit = currentEditItem();
        if (!edit) break;
        edit.extras = (edit.extras || []).filter(x => x.id !== trigger.dataset.extraId);
        openEditor(edit);
        break;
      }
      case "extra-pos": {
        const edit = currentEditItem();
        if (!edit) break;
        const extra = (edit.extras || []).find(x => x.id === trigger.dataset.extraId);
        if (!extra) break;
        extra.x = Number(trigger.dataset.x);
        extra.y = Number(trigger.dataset.y);
        extra.align = Number(trigger.dataset.x) <= 0.1 ? "left" : Number(trigger.dataset.x) >= 0.9 ? "right" : "center";
        trigger.closest(".st-pos").querySelectorAll("button").forEach(b => b.classList.toggle("on", b === trigger));
        const group = trigger.closest(".st-extra");
        group?.querySelectorAll("[data-s=extra-align]").forEach(b => b.classList.toggle("on", b.dataset.align === extra.align));
        scheduleEditor();
        break;
      }
      case "extra-align": {
        const edit = currentEditItem();
        if (!edit) break;
        const extra = (edit.extras || []).find(x => x.id === trigger.dataset.extraId);
        if (!extra) break;
        extra.align = trigger.dataset.align;
        trigger.closest(".st-align").querySelectorAll("button").forEach(b => b.classList.toggle("on", b === trigger));
        scheduleEditor();
        break;
      }
      case "extra-color-auto": {
        const edit = currentEditItem();
        if (!edit) break;
        const extra = (edit.extras || []).find(x => x.id === trigger.dataset.extraId);
        if (!extra) break;
        extra.color = "";
        const color = trigger.closest(".st-style-line")?.querySelector("input[type=color]");
        if (color) color.value = themePalette().ink;
        scheduleEditor();
        break;
      }
      case "cat-add": addCatalogItem(); break;
      case "cat-remove": removeCatalogItem(trigger.dataset.catId); break;
      case "cat-pick":
        catalog.picking = trigger.dataset.catId;
        el.catFile.click();
        break;
      case "cat-theme":
        catalog.theme = trigger.dataset.value;
        renderCatalogThemes();
        scheduleCatalog();
        break;
      case "cat-style":
        catalog.style = trigger.dataset.value;
        renderCatalogThemes();
        scheduleCatalog();
        break;
      case "cat-format":
        catalog.format = trigger.dataset.value;
        renderCatalogThemes();
        scheduleCatalog();
        break;
      case "cat-count": setCatalogCount(Number(trigger.dataset.value)); break;
      case "cat-share": shareCatalog(); break;
      case "cat-generate": generateCatalog(); break;
      case "cat-regen": generateCatalog(); break;
      case "cat-download-png": downloadCatalogPng(); break;
      case "cat-download-html": downloadCatalogHtml(); break;
      default: break;
    }
  }, { signal });

  root.addEventListener("change", e => {
    const t = e.target;
    if (t.dataset.s === "toggle") {
      const wrap = t.closest(".st-item");
      const it = wrap ? findItem(wrap.dataset.id) : null;
      if (it) { it.selected = t.checked; if (it.plan) updateMassExport(); else updateExport(); }
    }
    if (t.dataset.s === "text") {
      state.texts[t.dataset.field] = t.value;
      updateControls();
    }
    if (t.dataset.s === "mass-prod") {
      const id = t.dataset.id;
      state.mass.selected = t.checked
        ? [...new Set([...state.mass.selected, id])]
        : state.mass.selected.filter(x => x !== id);
      const wrap = t.closest(".st-mass-prod");
      if (wrap) wrap.classList.toggle("on", t.checked);
      updateMassControls();
    }
    if (t.id === "st-mass-qty") {
      state.mass.quantity = Math.max(1, Math.min(6, Number(t.value) || 1));
      t.value = state.mass.quantity;
      updateMassControls();
    }
    if (t.dataset.mass === "theme") {
      state.mass.theme = t.value;
      updateMassControls();
    }
    if (t.dataset.mass === "contact") {
      state.mass.includeContact = t.checked;
    }
    if (t.id === "st-mass-model") {
      storeMassModel(String(t.value || "").trim());
      updateMassControls();
    }
    if (t.dataset.mass === "price") {
      state.mass.price = t.value;
    }
    if (t.dataset.s === "deco-default") state.deco = t.value;
    if (t.dataset.s === "focus-default") state.focus = t.value;
    if (t.dataset.cat) {
      catalog[t.dataset.cat] = t.value;
      scheduleCatalog();
    }
    if (t.dataset.catField) {
      const it = catalog.items.find(i => i.id === t.dataset.catId);
      if (it) {
        const key = t.dataset.catField;
        it[key] = key === "link" ? t.value.trim() : t.value;
        if (key === "price" || key === "name") t.value = it[key];
        el.catSub.textContent = `${catalog.items.length} bolo(s) no catálogo · ${catalog.items.filter(i => i.name.trim() || i.img).length} preenchido(s)`;
        scheduleCatalog();
      }
    }
    if (t.closest("#st-modal") && applyEditorValue(t)) scheduleEditor();
  }, { signal });

  root.addEventListener("input", e => {
    const t = e.target;
    if (t.dataset.s === "text") state.texts[t.dataset.field] = t.value;
    if (t.dataset.mass === "info") state.mass.info = t.value;
    if (t.dataset.mass === "price") state.mass.price = t.value;
    if (t.dataset.cat) {
      catalog[t.dataset.cat] = t.value;
    }
    if (t.dataset.catField) {
      const it = catalog.items.find(i => i.id === t.dataset.catId);
      if (!it) return;
      const key = t.dataset.catField;
      it[key] = t.value;
      if (key === "name") {
        el.catSub.textContent = `${catalog.items.length} bolo(s) no catálogo · ${catalog.items.filter(i => i.name.trim() || i.img).length} preenchido(s)`;
      }
    }
    if (t.closest("#st-modal") && applyEditorValue(t)) {
      const out = t.parentElement?.querySelector("output");
      if (out) out.textContent = t.dataset.styleKey === "scale" ? `${t.value}%` : t.value;
      scheduleEditor();
    }
    if (t.closest("#st-catalog") && t.dataset.catField) scheduleCatalog();
  }, { signal });

  root.addEventListener("blur", e => {
    const t = e.target;
    if (t.dataset && t.dataset.price !== undefined) {
      if (t.dataset.s === "text" || t.dataset.catField) t.value = formatPrice(t.value);
      if (t.closest("#st-catalog") && t.dataset.catField) {
        const it = catalog.items.find(i => i.id === t.dataset.catId);
        if (it) { it.price = t.value; scheduleCatalog(); }
      }
    }
  }, true);

  el.file.addEventListener("change", e => {
    addFiles(e.target.files);
    e.target.value = "";
  }, { signal });

  el.folder.addEventListener("change", e => {
    addFiles(e.target.files);
    e.target.value = "";
  }, { signal });

  el.catFile.addEventListener("change", e => {
    const file = e.target.files?.[0];
    const id = catalog.picking;
    catalog.picking = "";
    e.target.value = "";
    if (file && id) pickCatalogPhoto(id, file);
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
  try {
    const saved = localStorage.getItem(MODEL_KEY) || "";
    if (saved) {
      state.mass.model = saved;
      if (el.massModel) el.massModel.value = saved;
    }
  } catch (e) { /* navegador sem localStorage */ }
  renderThemes();
  renderObjectives();
  renderGallery();
  renderCatalogThemes();
  renderCatalogItems();
  renderMassOptions();
  renderMassModels();
  renderMassResults();
  updateMassControls();
  updateControls();
  ensureFonts();
  (async () => {
    try {
      const business = await getBusiness();
      if (!signal.aborted) state.business = { ...DEFAULT_BUSINESS, ...business };
    } catch (e) { /* mantém os dados padrão */ }
  })();
}
