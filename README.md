# Pedido Já

App de pedidos por voz para loja de tênis e roupas, no mesmo molde do **Proximo**:
**Next.js + Tailwind + Firebase** (login do administrador e dados na nuvem) e instalável como app no Android.

O administrador entra, cadastra o cliente (nome, CPF, RG, celular) e fala o pedido:

> "cliente Gustavo, tênis Nike branco número 43 por 199 reais e duas camisetas Hering pretas tamanho M a 59"

O app separa produto, marca, cor, tamanho, quantidade e preço. Também entende números por extenso.

## 1. Criar o projeto no Firebase (uma vez)

1. Acesse https://console.firebase.google.com e clique em **Adicionar projeto** (ex.: `pedido-ja`).
2. **Authentication → Começar → Método de login**: ative **Google**, **Apple** e **E-mail/senha**
   (veja abaixo o que o login com Apple exige).
3. **Authentication → Usuários → Adicionar usuário**: crie o administrador com o e-mail
   `emerson9762@gmail.com` e uma senha. (Quem entrar com Google usando esse e-mail também é admin.)
4. **Firestore Database → Criar banco de dados** → modo de produção → região `southamerica-east1` (São Paulo).
5. **Configurações do projeto (engrenagem) → Seus apps → Web (`</>`)**: registre o app e copie os valores
   de `firebaseConfig` para o arquivo **`firebase-applet-config.json`** deste projeto.

### Login com Apple (Apple ID)

O botão já está pronto no app, mas a Apple exige uma conta **Apple Developer** (US$ 99/ano). Com ela:

1. Em https://developer.apple.com/account → **Identifiers**: crie um **App ID** com *Sign in with Apple*
   e um **Services ID** (ex.: `com.pedidoja.web`).
2. No Services ID, configure o domínio `SEU-PROJETO.firebaseapp.com` e a URL de retorno
   `https://SEU-PROJETO.firebaseapp.com/__/auth/handler`.
3. Em **Keys**, crie uma chave com *Sign in with Apple* e baixe o arquivo `.p8`.
4. No Firebase → Authentication → Apple: preencha Services ID, Team ID, Key ID e a chave `.p8`.

Se, no login com Apple, você escolher **ocultar o e-mail**, a Apple manda um e-mail
`...@privaterelay.appleid.com`. Coloque esse endereço na lista de administradores ou escolha
**compartilhar o e-mail**.

Para usar outro e-mail de administrador, troque em **`lib/config.ts`** e em **`firestore.rules`** (os dois).

> No primeiro login por e-mail/senha, o app envia um e-mail de confirmação. Confirme e toque em “Já confirmei”.

## Fotos dos produtos

Quando o app reconhece o produto falado (ex.: "tênis Nike branco"), mostra a imagem dele no item,
no pedido atual e na lista de pedidos.

- Na aba **Resumo → Fotos dos produtos** já aparecem: Tênis Nike, Camiseta Nike, Tênis Adidas,
  Camiseta Adidas e Camiseta Hering. Toque em **Adicionar foto** e tire a foto do produto (ou escolha da galeria).
- Em **Outro produto** você cadastra qualquer categoria + marca (ex.: Tênis Puma).
- Sem foto cadastrada, o app mostra um desenho do produto pintado na cor falada, com a marca embaixo.
- As fotos são reduzidas para 480 px e salvas no Firestore (coleção `fotos`), então aparecem em todos os celulares.

## 2. Rodar no computador

Pré-requisito: Node.js 20+.

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

## 3. Publicar (Firebase Hosting, grátis)

```bash
npx firebase login
npx firebase use --add        # escolha o projeto criado no passo 1
npm run deploy                # gera o site e publica site + regras do Firestore
```

O app fica em `https://SEU-PROJETO.web.app`.

## 3b. Publicar na Vercel (alternativa ao Firebase Hosting)

1. Em https://vercel.com → **Add New → Project** → importe o repositório `pedido-ja` do GitHub.
2. Framework: **Next.js** (detectado sozinho). Não precisa mudar nada. Clique em **Deploy**.
3. No Firebase → **Authentication → Configurações → Domínios autorizados**, adicione o domínio da Vercel
   (ex.: `pedido-ja.vercel.app`), senão o login com Google/Apple é recusado.
4. Regras do Firestore: publique uma vez com `npx firebase deploy --only firestore:rules`.

Cada `git push` na `main` publica uma nova versão na Vercel automaticamente.

## 4. Instalar no Android / gerar APK

- **Direto pelo Chrome:** abra o link no Chrome do celular → menu **⋮** → **Instalar aplicativo**.
  Funciona como app, com ícone próprio, e o microfone funciona.
- **Arquivo .APK:** use o https://www.pwabuilder.com com o link do app, ou o Bubblewrap:

```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest https://SEU-PROJETO.web.app/manifest.webmanifest
bubblewrap build
```

## 5. Subir no GitHub

```bash
git init
git add .
git commit -m "Pedido Já"
git branch -M main
git remote add origin https://github.com/emersonclash/pedido-ja.git
git push -u origin main
```

(Crie antes o repositório vazio `pedido-ja` em https://github.com/new, sem README.)

## Estrutura

```
app/            layout, página principal, manifest (PWA), estilos
components/     FirebaseProvider, Login, Clientes, NovoPedido, Pedidos, Resumo, Fotos, ProdutoImagem, PWAInstallButton
hooks/          usePWAInstall
lib/            firebase, config (e-mails admin), firestore-actions, fotos, interpretador (lê a frase), voz, formato, types
public/         ícones e service worker
firestore.rules regras de segurança: só administradores leem e gravam
```

Coleções no Firestore: `clientes`, `pedidos`, `fotos` e `config/contador` (numeração dos pedidos).

Para reconhecer marcas ou cores novas, edite as listas `MARCAS` e `CORES` em `lib/interpretador.ts`.
