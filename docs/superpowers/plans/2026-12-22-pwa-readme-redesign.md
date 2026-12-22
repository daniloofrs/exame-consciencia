# PWA README Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reescrever o `README.md` com foco total no PWA **Exame de Consciência**, integrando uma galeria visual real com os prints feitos no Redmi e alinhando todos os textos, recursos e métricas ao estado atual do repositório.

**Architecture:** Os prints reais do Redmi serão armazenados e otimizados em `docs/screenshots/` com nomes semânticos em `kebab-case`, referenciados por caminhos relativos no `README.md`. O texto seguirá a pirâmide invertida (NN/g) e os princípios fact-grounded da skill `readme-writer`: proposta de valor + demo imediata no topo, prova visual real no celular, privacidade, instalação offline, funcionalidades atualizadas (ex.: tema *Lírio & Hábito* / *Modo Círio*, `A-`/`A+` rápido, badge de salvamento), atalhos, estrutura/build/testes e detalhes secundários recolhidos em `<details>`.

**Tech Stack:** Markdown (GitHub Flavored Markdown), `docs/screenshots/` (PNG/WebP otimizados), Node.js (`node --test`), `scripts/build-web.js`.

**Spec:** Estado atual do PWA (`docs/index.html`, `docs/sw.js`, `src/data/examination_catalog.json`), histórico recente (`54155a5`, `f53acb1`, `7862a89`, `1d29ca5`) e correspondência visual (prints do Redmi fornecidos pelo usuário).

## Global Constraints

- **Zero alteração de código de produção:** este plano não altera `docs/index.html`, `docs/sw.js`, `src/data/examination_catalog.json` nem chaves de `localStorage`.
- **Somente fatos verificados:** todo número (14 categorias, 77 perguntas, 35 testes), comando, caminho e nome de tema deve vir diretamente do repositório atual.
- **Imagens leves e otimizadas:** manter prints do Redmi em `docs/screenshots/` com nomes `kebab-case`, largura legível (ex.: 400–450 px na exibição GFM via `<img width="...">`) e tamanho de arquivo enxuto (idealmente `< 300 KB` por imagem, `< 2 MB` no total).
- **Privacidade nos prints:** nenhum print pode conter nomes reais, notificações pessoais, fotos de perfil, e-mails ou anotações sensíveis.
- **Idioma e tom:** pt-BR claro, direto, humano e escaneável (sem paredes de texto, sem promessas não verificáveis, uso moderado de emojis e alerts GFM).

## Review Focus

- **Prints com caminho quebrado no GitHub:** se o nome do arquivo em `README.md` divergir em maiúsculas/minúsculas ou extensão do arquivo real em `docs/screenshots/`, o GitHub renderiza ícone quebrado — Task 4 verifica 100% dos caminhos de imagem.
- **Galeria gigante ou desalinhada no mobile/desktop:** prints verticais de celular em tamanho natural ocupam várias telas seguidas; usar `<table align="center">` ou `<p align="center">` com `width` fixo (ex.: `220`–`240`) mantém 3–4 telas lado a lado no desktop e empilha limpo no celular.
- **Desalinhamento com o estado atual do app:** o `README.md` antigo ainda cita *Visual Breviário (Modo Penumbra)* em vez do redesign *Lírio & Hábito* / *Modo Círio* (`7862a89`) e omite recursos recentes (`A-`/`A+` rápido, badge de salvamento, swipe-dismiss em sheets, traduções do latim) — Task 2 audita os textos reais antes da reescrita.
- **Imagens pesadas no clone git:** PNGs crus de tela Full HD+ do Redmi costumam pesar 1–3 MB cada; redimensionar/comprimir antes do commit evita inchar o repositório.
- **Arquivos antigos ou `.DS_Store`/lixo em `docs/screenshots/`:** incluir apenas os prints selecionados para o README e garantir que o `sw.js` não precise ser tocado (o GitHub Pages serve `docs/screenshots/` estaticamente sem afetar o cache offline do app).

---

### Task 1: Selecionar, nomear e otimizar os prints do Redmi

**Files:**
- Create: `docs/screenshots/*.png` (ou `.webp`) — conjunto final de prints selecionados do Redmi

**Interfaces:**
- Consumes: prints originais do Redmi fornecidos pelo usuário (caminho local ou anexos).
- Produces: conjunto curado e otimizado em `docs/screenshots/` com nomes `kebab-case` numerados na ordem da jornada do usuário (ex.: `01-exame-lista.png`, `02-busca-categorias.png`, `03-modo-cirio.png`, `04-modo-confessionario.png`, `05-oracoes-guia.png`, `06-instalar-pwa.png`).

- [ ] **Step 1: Receber e inventariar os prints do Redmi**

Listar todos os arquivos enviados/indicados pelo usuário, revisar cada print (sem dados pessoais ou notificações visíveis) e selecionar os **4 a 6 prints** que melhor representam o fluxo completo do PWA:
1. Tela principal do exame (visão clara / padrão)
2. Navegação por categoria / busca / `A-` `A+`
3. Tema escuro (*Hábito / Modo Círio*)
4. Modo Confessionário (itens marcados / prontos para confissão)
5. Guia do Penitente / Ato de Contrição / Orações
6. (Opcional) PWA instalado na tela inicial do Redmi ou impressão/PDF

- [ ] **Step 2: Redimensionar e comprimir para `docs/screenshots/`**

Salvar as imagens finais em `docs/screenshots/` com largura alvo ~`720px` (mantendo nitidez em telas Retina) e compressão PNG/WebP para ficar abaixo de `~300 KB` por arquivo.

- [ ] **Step 3: Conferir tamanho e nomenclatura**

Run: `Get-ChildItem docs\screenshots | Select-Object Name, @{Name='KB';Expression={[math]::Round($_.Length/1KB,1)}}`
Expected: apenas os prints selecionados, nomes `kebab-case`, sem arquivos temporários e peso total enxuto.

- [ ] **Step 4: Commit dos assets**

```bash
git add docs/screenshots/
git commit -m "docs: add curated Redmi PWA screenshots"
```

---

### Task 2: Auditar fatos e novidades reais do PWA

**Files:**
- Read: `docs/index.html`, `docs/sw.js`, `docs/manifest.webmanifest`, `src/data/examination_catalog.json`, `scripts/build-web.js`

**Interfaces:**
- Consumes: estado atual do repositório após commit `54155a5`.
- Produces: ficha de fatos verificados (nome do tema/modo escuro, `CACHE_NAME`, contagem de categorias/perguntas, atalhos de teclado, chaves de `localStorage`, recursos reais, link de demo e `@danilo.code`).

- [ ] **Step 1: Extrair métricas e configurações reais**

Run: `node -e "const c=require('./src/data/examination_catalog.json'); const cats=c.categories||c; console.log('categories:',cats.length,'questions:',cats.reduce((a,x)=>a+x.questions.length,0));" ; Select-String -Path docs\sw.js -Pattern "CACHE_NAME" ; Select-String -Path docs\manifest.webmanifest -Pattern "name|short_name|display|theme_color"`
Expected: `categories: 14`, `questions: 77`, `CACHE_NAME` atual e metadados reais do manifest.

- [ ] **Step 2: Conferir diferenças entre o `README.md` atual e o app real**

Registrar todos os pontos desatualizados ou ausentes no `README.md` atual:
- Confirmar nomenclatura visual atual (`Lírio & Hábito` e `Modo Círio`) vs texto antigo (`Visual Breviário / Modo Penumbra`).
- Confirmar recursos recentes (`A-`/`A+` rápido, badge de salvamento, swipe-dismiss em sheets, status de wake-lock, traduções do latim, assinatura `@danilo.code`).
- Confirmar comandos reais em `package.json`, `scripts/build-web.js` e `tests/web/*.test.js` (35 testes passando).

---

### Task 3: Reescrever `README.md` com foco no PWA e galeria visual

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: arquivos criados em `docs/screenshots/` (Task 1) e ficha de fatos verificados (Task 2).
- Produces: novo `README.md` escaneável, centrado no PWA, com galeria visual do Redmi.

- [ ] **Step 1: Estruturar as seções na ordem NN/g (pirâmide invertida)**

Ordem exata das seções no `README.md`:
1. **Hero compacto:** título, subtítulo de 1 linha (proposta de valor), badges reais (Demo GitHub Pages, Testes `35 passing`, PWA Offline, Licença MIT) e link direto de abertura.
2. **Veja no Celular (Prints reais no Redmi):** destaque principal com tabela GFM centralizada (`2` ou `3` colunas por linha, `<img src="docs/screenshots/..." width="220" alt="...">` + legenda objetiva de 1 linha em cada célula) mostrando o app em uso real.
3. **Privacidade em Primeiro Lugar:** bullets diretos (100% offline/Service Worker, zero backend/cadastro/telemetria, destruição total pós-absolvição mantendo apenas a data da última confissão, proteção no alternador de apps).
4. **Como Instalar e Usar (PWA):** passo a passo curto para Android (Chrome) e iPhone (Safari) + nota curta sobre modo avião/igreja sem sinal.
5. **Funcionalidades Principais:** lista escaneável com negrito inicial cobrindo catálogo (14 categorias / 77 perguntas), swipe horizontal + barra de progresso, Modo Confessionário + Wake Lock + status visual, faltas livres personalizadas, Ato de Contrição (breve/tradicional), tema *Lírio & Hábito* / *Modo Círio*, Modo Papel (PDF/impressão), Guia do Penitente + orações com traduções do latim, busca rápida, `A-`/`A+` rápido e badge de salvamento.
6. **Atalhos de Teclado (Desktop e iPad):** tabela com `<kbd>` (`→`, `←`, `/`, `Esc`).
7. **Desenvolvimento, Build e Testes:** blocos copiáveis para clonar, rodar `node --test tests/web/*.test.js` e recompilar o PWA com `node scripts/build-web.js` (+ árvore enxuta do projeto).
8. **Outras Versões (recolhidas):** `<details>` para Expo/React Native (`npm install && npm start`) e iOS nativo (Swift 6 / SwiftUI / `.ipa` via GitHub Actions), mantendo o foco do README no PWA.
9. **Autor e Licença:** crédito `@danilo.code` (Instagram) e licença MIT.

- [ ] **Step 2: Revisar legibilidade e copy**

Garantir que não há paredes de texto (> 3–4 linhas seguidas), que todas as legendas das imagens descrevem o que o usuário realmente vê no print, que os caminhos de imagem são relativos (`docs/screenshots/...`) e que nenhuma afirmação carece de evidência no repositório.

- [ ] **Step 3: Commit do `README.md`**

```bash
git add README.md
git commit -m "docs: rewrite PWA README with Redmi screenshots gallery"
```

---

### Task 4: Validar links, imagens e regressão

**Files:**
- Read: `README.md`, `docs/screenshots/*`

**Interfaces:**
- Consumes: `README.md` atualizado (Task 3) e `docs/screenshots/` (Task 1).
- Produces: confirmação verificada de 0 imagens quebradas, 0 links internos quebrados e 35/35 testes passando.

- [ ] **Step 1: Validar referências de imagem e links locais no `README.md`**

Run: `node -e "const fs=require('fs'); const md=fs.readFileSync('README.md','utf8'); const refs=[...md.matchAll(/(?:src=\"|\]\()([^\"#)]+)/g)].map(m=>m[1]).filter(r=>!r.startsWith('http')); const missing=refs.filter(r=>!fs.existsSync(r)); console.log('checked:',refs.length,'missing:',missing); if(missing.length) process.exit(1);"`
Expected: `missing: []` e exit code `0`.

- [ ] **Step 2: Confirmar que o PWA não sofreu regressão**

Run: `node --test tests/web/*.test.js`
Expected: `pass 35`, `fail 0`.

- [ ] **Step 3: Revisar `git status` e `git diff --stat`**

Run: `git status --short ; git diff --stat HEAD~2`
Expected: apenas `README.md` e `docs/screenshots/*` modificados/criados nos commits da tarefa (sem alterar `docs/index.html`, `docs/sw.js` ou o catálogo).
