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
js/studio.js          Mundo Doce Studio: interface e fluxo
css/studio.css        estilos do Studio
assets/img/           fotos reais           assets/ornaments/ ilustrações de Natal (SVG)
tests.mjs             testes (node tests.mjs)
tests-studio.mjs      testes do Studio (node tests-studio.mjs)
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
node tests-studio.mjs   # layouts, textos automáticos, nomes de arquivo e ZIP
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
- **Campanha de Natal** — marca quais produtos aparecem em "Destaques da vitrine".
  Sem nenhum marcado, o site mostra os três primeiros com foto.
- **Mundo Doce Studio** — gera Stories 1080×1920 em lote a partir das fotos, direto no
  navegador (sem servidor, sem IA paga). Upload múltiplo/arrastar-e-soltar/pasta, tema
  (Natal, Elegante, Promoção, Destaque, Minimalista), objetivo, textos opcionais com
  preenchimento automático, 8 layouts alternados, decoração com os SVGs de Natal,
  progresso real por imagem, galeria com zoom, regenerar individual, editor simples
  (título/subtítulo/CTA/preço/layout/decoração/posição) e download PNG ou ZIP.
- Categorias, Galeria (upload ImgBB), Empresa e Configurações seguem como antes.

## 5) Como funciona o pedido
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
- Ou **Netlify / Vercel / GitHub Pages**: envie a pasta inteira. `/admin/` funciona como rota.
- A Vercel publica o site; as regras do Firestore são publicadas no Console do Firebase.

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
