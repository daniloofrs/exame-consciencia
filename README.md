<div align="center">

<img width="60%" src="docs/screenshots/hero-emblem.png" alt="Logo e emblema Exame de Consciência" />

### Um guia católico e 100% offline para o Exame de Consciência

Prepare-se para o sacramento da confissão direto no navegador do celular, instale como app (PWA) e mantenha sigilo absoluto — sem cadastro, sem cookies e sem envio de pecados ou notas.

**[Abrir o aplicativo →](https://daniloofrs.github.io/exame-consciencia/)** · [Instalar](#instalar) · [Funcionalidades](#funcionalidades) · [Privacidade](#privacidade)

</div>

<img width="100%" src="docs/screenshots/banner-claro-escuro.png" alt="Contraste entre o tema claro Lírio & Hábito e o tema escuro Modo Círio (Penumbra)" />

| Exame, busca e notas | Modo Círio (Penumbra) |
| :---: | :---: |
| ![GIF marcando faltas e notas rápidas](docs/screenshots/zoom-exame-notas.gif) | ![GIF alternando tema claro e Modo Círio](docs/screenshots/zoom-modo-cirio.gif) |
| **Modo Confessionário** | **Orações e 5 Passos** |
| ![GIF riscando itens no Modo Confessionário](docs/screenshots/zoom-confessionario.gif) | ![GIF abrindo Orações do Breviário](docs/screenshots/zoom-oracoes.gif) |

## Funcionalidades

- **Roteiro litúrgico completo:** 14 categorias e 77 perguntas cobrindo os Dez Mandamentos, Preceitos da Igreja, Pecados Capitais, Deveres de Estado e Pecados Veniais.
- **Busca e navegação rápida:** filtre faltas em tempo real, deslize (`‹ ›`) entre etapas ou toque em *Mudar etapa* para saltar direto.
- **Notas com atalhos de frequência:** ao marcar um item, use `1×`, `2×`, `3×` ou `Várias vezes` (ou escreva uma observação curta).
- **Feedback discreto de salvamento:** badge `✓ Salvo neste aparelho` sempre que houver rascunho ativo.
- **Modo Confessionário com tela ativa:** usa Screen Wake Lock para impedir a tela de apagar durante a confissão; toque em cada item após declará-lo para riscá-lo.
- **Ato de Contrição ajustável:** alterne com um toque entre as fórmulas **Breve** e **Tradicional**.
- **Modo Círio (Penumbra):** paleta escura *Hábito & Ouro Trigo* para leitura confortável e discreta dentro da igreja.
- **Guia do Penitente e 5 orações:** os 5 passos da confissão, Oração antes do Exame, Ato de Contrição, Ação de Graças, Oração de Santo Tomás de Aquino e Salmo 50 (*Miserere*).
- **Escala de leitura (`A±`) e Modo Papel:** ajuste o tamanho da fonte direto no início ou imprima/salve em PDF com fundo branco limpo.

Ao confirmar a absolvição, todas as faltas marcadas, anotações pessoais e eventual lembrete anterior são destruídos imediatamente da memória local — apenas a data da última confissão permanece (e, se o usuário desejar, pode salvar um lembrete descartável pós-confissão, exibido recolhido na tela inicial).

## Instalar

**[Abrir daniloofrs.github.io/exame-consciencia](https://daniloofrs.github.io/exame-consciencia/)** no celular (funciona em modo avião após o primeiro acesso):

1. **Android (Chrome):** toque no menu `⋮` → **Instalar aplicativo** (ou **Adicionar à tela inicial**).
2. **iPhone (Safari):** toque em **Compartilhar** → **Adicionar à Tela de Início**.
3. Abra pelo ícone na tela inicial para usar em tela cheia, sem sinal de internet.

## Rodar localmente

### Pré-requisitos

- Node.js (suíte de testes usa `node:test` nativo, sem dependências extras para o PWA).

### Clonar e testar

```bash
git clone https://github.com/daniloofrs/exame-consciencia.git
cd exame-consciencia
node --test tests/web/*.test.js
```

### Recompilar o PWA

Após editar o catálogo (`src/data/examination_catalog.json`) ou o gerador:

```bash
node scripts/build-web.js
```

Para iniciar a versão React Native no Expo Go:

```bash
npm install
npm start
```

## Atalhos de teclado

No desktop ou iPad com teclado físico:

| Tecla | Ação |
| :---: | :--- |
| <kbd>→</kbd> | Avançar para a próxima etapa |
| <kbd>←</kbd> | Voltar para a etapa anterior |
| <kbd>/</kbd> | Focar no campo de busca |
| <kbd>Esc</kbd> | Fechar painéis flutuantes e orações |

## Estrutura do projeto

| Caminho | Finalidade |
| :--- | :--- |
| `docs/` | PWA publicado no GitHub Pages (`index.html`, `sw.js`, `manifest.webmanifest`, `screenshots/`) |
| `src/` | Implementação React Native / Expo e catálogo litúrgico JSON |
| `ExameConsciencia/` | App nativo para iOS em Swift 6 e SwiftUI |
| `scripts/` | Compilador web (`build-web.js`) e scripts de validação |
| `tests/web/` | Suíte automatizada de regressão e compatibilidade (`node:test`) |
| `worker/` | Contador anônimo de aparelhos únicos (Cloudflare Worker + KV) |
| `.github/workflows/` | CI para validação e testes web (`ci.yml`) |

## Privacidade

O aplicativo não pede cadastro, não usa cookies, não armazena IPs e nunca envia pecados, notas ou datas para servidores externos. Todo o conteúdo do exame permanece localmente no navegador do seu aparelho:

- **Armazenamento offline:** o Service Worker (`docs/sw.js`, versionado automaticamente por hash `exame-consciencia-v17-*`) mantém o app e as fontes locais disponíveis em cache. Nenhuma atualização limpa `localStorage`, `sessionStorage` ou `IndexedDB`.
- **Contagem anônima de aparelhos únicos:** na primeira abertura com internet, o app envia um único `POST /hit` vazio para o endpoint próprio em Cloudflare Worker + KV apenas para somar `+1` no total de aparelhos. Após o sucesso, grava `usage_counted_v1 = "true"` para não repetir o envio. Se estiver offline, tenta na próxima abertura com internet.
- **Chaves locais utilizadas:** `confession_draft` (itens marcados e notas), `last_confession_date` (data da última confissão), `post_confession_reminder` (opcional e descartável: penitência/propósito pós-confissão, exibido recolhido na Home e recolhido automaticamente ao trocar de app), `privacy_shield_mode` (`cross` ou `psalm22`), `text_size_multiplier`, `contrition_formula`, `confession_view_mode`, `low_light_mode`, `pwa_install_dismissed`, `pwa_visit_count` e `usage_counted_v1`.
- **Destruição pós-absolvição:** confirmar a absolvição remove imediatamente os pecados marcados, anotações, qualquer estado de "Desfazer" e eventual lembrete pós-confissão anterior da memória e de outras abas abertas, preservando apenas a data da última confissão.
- **Botão Ocultar:** esconde instantaneamente o conteúdo da tela (modo Cruz ou camuflagem Salmo 22) ao tocar no escudo ou automaticamente ao alternar de aplicativo.

<details>
<summary><strong>Versão nativa iOS (Swift 6 & SwiftUI)</strong></summary>

<br>

Além do PWA, o repositório mantém uma versão nativa em Swift 6 e SwiftUI em `ExameConsciencia/`:

- Persistência temporária protegida por hardware (`FileProtectionType.complete`).
- O workflow `.github/workflows/build-ios.yml` gera o projeto via XcodeGen, roda os testes unitários e produz o `.ipa` para instalação via AltStore, Sideloadly ou Xcode.

</details>

---

Feito por [@danilo.code](https://instagram.com/danilo.code) · [Todos os direitos reservados](LICENSE)

*Sob a intercessão de São Carlo Acutis.*
