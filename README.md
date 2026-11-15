# Mundo Doce Confeitaria — Site + Pedidos por WhatsApp + Painel

Site estático (HTML/CSS/JS puro, sem build) com Firebase Firestore e ImgBB.

## Estrutura
```
index.html            site público (vitrine, carrinho, galeria, contato)
admin/index.html      painel  → /admin
js/config.js          Firebase, chave ImgBB padrão, dados iniciais
js/db.js              camada Firestore      js/cart.js  carrinho + mensagem WhatsApp
js/site.js            site público          js/admin.js painel
css/ assets/img/      estilos e fotos       tests.mjs   testes (node tests.mjs)
firestore.rules  firebase.json              (publicação)
```

## 1) Firestore (obrigatório, 2 min)
1. Console Firebase → projeto **mundodoceconfeitaria-747ac** → *Build → Firestore Database → Criar banco* (modo produção).
2. Aba **Regras** → cole o conteúdo de `firestore.rules` → *Publicar*.

## 2) Testar localmente
Módulos ES exigem servidor (não abre com duplo clique):
```
cd mundo-doce && python3 -m http.server 8000
```
Site: http://localhost:8000 · Painel: http://localhost:8000/admin/

## 3) Primeiro acesso ao painel
- Usuário `admin` · Senha `acesso123` → troque em **Configurações → Acesso**.
- No Dashboard clique **Importar catálogo inicial** (8 produtos com as fotos enviadas).
- **Os preços iniciais estão como "Sob consulta"**: edite cada produto e informe o valor real.
  Enquanto o Firestore estiver vazio, o site mostra esse mesmo catálogo inicial.

## 4) Publicar
- **Firebase Hosting:** `npm i -g firebase-tools && firebase login && firebase init hosting` (public = `.`, não sobrescrever arquivos) → `firebase deploy`.
- Ou **Netlify / Vercel / GitHub Pages**: envie a pasta inteira. `/admin/` funciona como rota.
- No Console Firebase → Authentication → Settings → domínios autorizados não é necessário (não usa Auth).

## 5) ImgBB
A chave fornecida já vem pré-configurada. Troque/teste em **Configurações → ImgBB** (fica salva no navegador). Upload em produtos e galeria devolve a URL e salva no Firestore.

## Como funciona o pedido
Adicionar → carrinho (gaveta/barra fixa no celular, salvo no aparelho) → **FINALIZAR PEDIDO** abre `wa.me/5586999785285` com mensagem pronta (itens, quantidades, preço unitário, subtotais e total). Carrinho vazio não finaliza. Produtos “sob consulta” entram como “preço a combinar”.

## Segurança (leia)
O painel usa usuário/senha simples conforme solicitado, **sem Firebase Auth**. A senha é guardada como hash SHA‑256 no Firestore, mas o login roda no navegador e as regras precisam permitir escrita pública — ou seja, quem souber a estrutura técnica pode alterar o catálogo. Adequado para começar; para blindar, migre depois para Firebase Auth (e-mail/senha) e restrinja `allow write` a `request.auth != null`. A API Key do Firebase/ImgBB em apps web é pública por natureza.
