# Mundo Doce Confeitaria — Site + Encomendas + Painel

Site estático (HTML/CSS/JS puro, sem build) com Firebase Firestore e ImgBB.
A vitrine é uma edição de Natal e o fluxo principal é **encomenda com data marcada**:
o cliente escolhe o doce, tamanho, quantidade, data de retirada/entrega e envia a
solicitação pelo WhatsApp. O pedido também é registrado no painel.

## Estrutura
```
index.html            site público (hero, como funciona, vitrine, presentes, galeria, contato)
admin/index.html      painel  → /admin
js/config.js          Firebase, chave ImgBB padrão, catálogo inicial
js/db.js              camada Firestore (catálogo, pedidos e agenda)
js/cart.js            carrinho, opções, mensagem do WhatsApp (testável em Node)
js/site.js            site público          js/admin.js  painel
css/style.css         site                  css/admin.css painel
js/studio-engine.js   Mundo Doce Studio: motor de composição (Canvas 2D)
js/studio-texts.js    textos automáticos por tema/objetivo
js/studio-zip.js      gerador de ZIP sem dependências (store + CRC32)
js/studio-catalog.js  catálogo HTML compartilhável (links por bolo)
js/studio-assets.js   catálogo de assets (manifest + /api/assets) e carregamento
js/studio-compose.js  renderizador de composições livres vindas da IA (Canvas)
js/studio.js          Mundo Doce Studio: interface e fluxo
css/studio.css        estilos do Studio
api/gemini.js         backend seguro do Gemini: cadastro de produto com IA (a chave fica no servidor)
api/assets.js         lista os assets reais das pastas (fallback: assets/manifest.json)
lib/composition.js    esquema, normalização e edições das composições (compartilhado)
lib/asset-labels.js   rótulos em português dos assets
scripts/build-assets.mjs  gera assets/manifest.json a partir das pastas
assets/ornaments/     ilustrações de Natal (SVG)
assets/backgrounds/   fundos (opcional — veja o LEIA-ME)
assets/elements/      elementos extras (opcional — veja o LEIA-ME)
vercel.json           duração das funções e inclusão dos assets no deploy
css/polish.css        decoração em CSS e ajustes de desempenho (site público)
js/util.js            esc/imgSrc sem Firebase (site abre sem esperar o banco)
assets/img/           fotos reais           assets/ornaments/ ilustrações de Natal (SVG)
tests.mjs             testes (node tests.mjs)
tests-studio.mjs      testes do Studio (node tests-studio.mjs)
tests-mass.mjs        testes da geração em massa e do catálogo de assets
firestore.rules  firebase.json
```

## 1) Firestore — publique as regras (obrigatório, 2 min)
1. Console Firebase → projeto **mundodoceconfeitaria-747ac** → *Build → Firestore Database*.
2. Aba **Regras** → cole o conteúdo de `firestore.rules` → *Publicar*.

As regras atuais do arquivo liberam o catálogo (como antes) e acrescentam:
- `orders` — pedidos enviados pelo site (o painel lê e atualiza o status);
- `settings/agenda` — datas indisponíveis.

**Sem publicar as regras**, o site continua funcionando (o pedido abre no WhatsApp),
mas o pedido não é registrado no painel e a agenda não consegue salvar datas
bloqueadas. O painel mostra um aviso com esse passo.

## 2) Testar localmente
Módulos ES exigem servidor (não abre com duplo clique):
```
python3 -m http.server 8000
```
Site: http://localhost:8000 · Painel: http://localhost:8000/admin

Testes (Node 18+, sem dependências):
```
node tests.mjs          # carrinho, preços e mensagem do WhatsApp
node tests-studio.mjs   # layouts, textos, nomes, ZIP, grade do catálogo e links
node tests-mass.mjs     # composições da IA, normalização, edições e assets reais
```

Após adicionar/remover arquivos em `assets/`, regenere o catálogo:
```
npm run build:assets    # grava assets/manifest.json
```

## 3) Primeiro acesso ao painel
- Usuário `admin` · Senha `acesso123` → troque em **Configurações → Acesso**.
- Se o catálogo estiver vazio, use **Produtos → Importar catálogo inicial**.
- Os preços iniciais estão como "Sob consulta": edite cada produto e informe o valor real.

## 4) Painel
- **Dashboard** — pedidos aguardando, em andamento, próximas encomendas, agenda dos
  próximos 7 dias, resumo por status e pontos de atenção (produtos sem preço/inativos).
- **Pedidos** — busca por nome, telefone ou código; filtro por status; detalhe com
  itens, data, observações e total; troca de status (recebido → confirmado → em
  produção → concluído/cancelado) e atalho para o WhatsApp do cliente.
- **Agenda** — calendário mensal e semanal, contagem de encomendas por dia, destaque
  para dias com mais de uma encomenda, lista do dia e controle de **datas
  indisponíveis** (o site não aceita pedido nessas datas).
- **Produtos** — cadastro, edição, exclusão, preços, descrição, imagem (ImgBB ou URL),
  categorias, disponibilidade e **tamanhos/opções** (`Rótulo | Preço` por linha).
  - **Cadastro rápido com IA** — em *Novo produto*, escreva o produto (“naked cake de
    morango”, “caseirinho de coco”) e clique em **Preencher**: o Gemini sugere nome,
    categoria, descrição e tamanhos. O preço vem em branco (= “a combinar”) e você
    digita o valor se quiser. Se você citar um preço no texto, ele é usado.
  - **Cadastro por fotos (em lote)** — em *Produtos → Cadastrar por fotos*, arraste
    várias fotos de uma vez (até 60). O Gemini olha cada foto e preenche nome,
    categoria e descrição; o preço fica em branco. Você confere, digita os preços e
    clica em **Salvar produtos** — as fotos vão para o ImgBB e os produtos são criados
    em sequência. A IA não inventa sabores, tamanhos nem preços: descreve o que a foto
    mostra.
- **Campanha de Natal** — marca quais produtos aparecem em "Destaques da vitrine".
  Sem nenhum marcado, o site mostra os três primeiros com foto.
- **Mundo Doce Studio** — duas ferramentas no mesmo lugar, geradas no navegador:
  - **Stories em lote** — uma arte 1080×1920 por foto. Upload múltiplo/arrastar-e-soltar/
    pasta, tema, objetivo, textos opcionais com preenchimento automático, 10 layouts
    alternados (incluindo cartaz e faixa de festa), decoração natalina variada por arte,
    progresso real, galeria com zoom, regenerar individual, download PNG ou ZIP.
  - **Editor de textos** — depois de gerar, editar título, subtítulo, chamada, preço,
    nome do produto e texto pequeno; mostrar/ocultar cada texto; mudar tamanho, cor,
    alinhamento e posição; adicionar textos livres com etiqueta legível; alterar layout/
    decoração/recorte; voltar ao layout original. A prévia e o PNG usam a mesma composição.
  - **Tabela de 9 bolos** — catálogo vertical com até 9 bolos (foto, nome, preço e link
    de encomenda por bolo). A grade se adapta de 1 a 9 itens, respeita a área segura e não
    exibe preço ou link não informados. Exporta o banner em PNG e um catálogo HTML
    autocontido, com as fotos embutidas e os links clicáveis para compartilhar.
- Categorias, Galeria (upload ImgBB), Empresa e Configurações seguem como antes.

## 5) Como funciona o pedido

O site tem dois caminhos principais: **Ir para o cardápio** (navegação, no topo e nas
seções) e **Finalizar pedido** (na gaveta do pedido, que monta a mensagem completa e
abre o WhatsApp). Os botões repetidos de WhatsApp espalhados pelas seções foram
removidos; o contato direto continua na seção **Contato** e no rodapé.

1. Cliente escolhe produto (e tamanho, quando cadastrado), quantidade e adiciona ao pedido.
2. No carrinho informa **data desejada** (ou marca "quero combinar"), retirada/entrega,
   nome, WhatsApp e observações.
3. Ao enviar, o pedido é gravado em `orders` com status **recebido** e a conversa abre em
   `wa.me/5586999785285` com itens, quantidades, opções, preços quando existem, total,
   data, contato e observações.
4. A mensagem deixa claro que é uma **solicitação**: a confeitaria confirma a data na conversa.
5. Nada é confirmado automaticamente — a agenda só vale depois que a dona confirma.

## 6) Publicar
- **Firebase Hosting:** `firebase deploy` (public = `.`, sem sobrescrever arquivos).
- Ou **Netlify / GitHub Pages**: envie a pasta inteira. `/admin/` funciona como rota.
- A Vercel publica o site; as regras do Firestore são publicadas no Console do Firebase.

### Vercel + Gemini (cadastro de produto com IA)
O site continua estático; só as funções em `api/` rodam no servidor.
1. Importe o repositório na Vercel (framework **Other**, sem build).
2. **Settings → Environment Variables** → crie `GEMINI_API_KEY` com sua chave do
   Google AI Studio (https://aistudio.google.com/apikey). Ela fica só no servidor e
   **nunca** vai para o navegador. Opcional: `GEMINI_MODEL` (padrão `gemini-3.8-flash`).
3. Faça o deploy. `vercel.json` já define `maxDuration: 60` para `/api/gemini` e inclui
   `assets/**` em `/api/assets`.
4. Abra o painel → **Produtos** → **+ Novo produto** → escreva o produto e clique em
   **Preencher**, ou use **Cadastrar por fotos** e mande várias imagens de uma vez.
   Sem a chave, o painel mostra “GEMINI_API_KEY não configurada” e o
   cadastro manual continua funcionando normalmente.
   O modelo padrão é `gemini-3.8-flash` (ou o que estiver em `GEMINI_MODEL`). O servidor
   consulta `/v1beta/models` com a sua chave e tenta automaticamente o substituto
   indicado pelo Google quando um modelo é aposentado, então o cadastro não para de
   funcionar a cada troca de geração. Cada sugestão é uma chamada curta (uma por
   produto), com orçamento interno de ~45s; se o Gemini demorar, a função responde um
   504 explicativo em JSON em vez de deixar o gateway matar a requisição.

A chave **nunca** vai para o navegador nem para o repositório: fica só na variável de
ambiente `GEMINI_API_KEY` da Vercel (ou num `.env` local, que não deve ser versionado).
Sem chave, os testes e o resto do painel funcionam normalmente.

## 7) ImgBB
A chave fornecida já vem pré-configurada. Troque/teste em **Configurações → ImgBB**
(fica salva no navegador). Upload em produtos e galeria devolve a URL e salva no Firestore.

## Segurança (leia)
O painel usa usuário/senha simples, **sem Firebase Auth**. A senha é guardada como hash
SHA‑256 no Firestore, mas o login roda no navegador e as regras precisam permitir escrita
pública — ou seja, quem souber a estrutura técnica pode alterar catálogo e pedidos.
Adequado para começar; para blindar, migre para Firebase Auth (e-mail/senha) e restrinja
`allow write` a `request.auth != null`. A API Key do Firebase/ImgBB em apps web é pública
por natureza.
