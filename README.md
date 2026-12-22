# Exame de Consciência

[![Demo Online](https://img.shields.io/badge/Demo-GitHub%20Pages-B8965A?style=flat&logo=github)](https://daniloofrs.github.io/exame-consciencia/)
[![Testes](https://img.shields.io/badge/Testes-35%20passing-brightgreen?style=flat)](tests/web/)
[![PWA](https://img.shields.io/badge/PWA-100%25%20Offline-2F241A?style=flat)](docs/)
[![Licença](https://img.shields.io/badge/Licen%C3%A7a-MIT-green?style=flat)](LICENSE)

Aplicativo web progressivo (PWA) católico para preparação prática e discreta do exame de consciência antes do sacramento da confissão. Roda direto no navegador do celular, instala como app na tela inicial e funciona 100% offline.

**[Abrir o aplicativo → daniloofrs.github.io/exame-consciencia](https://daniloofrs.github.io/exame-consciencia/)**

---

## Como o app se parece no celular

<p align="center">
  <img src="docs/screenshots/demo-fluxo-wide.gif" width="100%" alt="Demonstração do fluxo completo no celular: Início, Exame, Modo Círio e Confessionário" /><br />
  <sub><em>Fluxo completo: Início → Exame → Modo Círio → Confessionário</em></sub>
</p>

Capturas estáticas reais do PWA em viewport mobile (`393×851` @ 2x):

<table align="center">
  <tr>
    <td align="center">
      <img src="docs/screenshots/01-inicio.png" width="210" alt="Tela inicial no tema Lírio & Hábito" /><br />
      <sub><strong>Início (Lírio &amp; Hábito)</strong><br />Tempo desde a última confissão e atalhos rápidos</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/02-exame.png" width="210" alt="Tela de exame com busca, progresso e itens marcados" /><br />
      <sub><strong>Exame Guiado</strong><br />Busca, progresso, notas rápidas e <em>Salvo neste aparelho</em></sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/03-modo-cirio.png" width="210" alt="Exame no Modo Círio escuro" /><br />
      <sub><strong>Modo Círio (Penumbra)</strong><br />Tema escuro <em>Hábito &amp; Ouro Trigo</em> para a igreja</sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="3">
      <table>
        <tr>
          <td align="center">
            <img src="docs/screenshots/04-confessionario.png" width="210" alt="Tela de confissão com roteiro e Ato de Contrição" /><br />
            <sub><strong>Modo Confessionário</strong><br />Diálogo litúrgico, itens a declarar e Ato de Contrição</sub>
          </td>
          <td align="center">
            <img src="docs/screenshots/05-oracoes.png" width="210" alt="Painel de Orações do Breviário" /><br />
            <sub><strong>Orações do Breviário</strong><br />Preparação, contrição, ação de graças e Salmo 50</sub>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>

---

## Privacidade em primeiro lugar

> [!IMPORTANT]
> Não há cadastro, servidor próprio, banco de dados nem telemetria. Tudo acontece apenas no seu aparelho.

- **100% offline:** o Service Worker (`exame-consciencia-v9`) mantém o app disponível mesmo em modo avião ou sem sinal dentro da igreja.
- **Destruição pós-absolvição:** ao confirmar a absolvição, todas as faltas marcadas e anotações pessoais são apagadas imediatamente da memória local.
- **Apenas a data permanece:** o app guarda somente o dia da sua última confissão (ex.: *"Há 14 dias"*).
- **Botão Ocultar:** esconde instantaneamente a tela se alguém olhar por perto ou ao alternar de aplicativo.

---

## Como instalar (PWA)

Abra **[daniloofrs.github.io/exame-consciencia](https://daniloofrs.github.io/exame-consciencia/)** no celular:

- **Android (Chrome):** toque no menu `⋮` → **Instalar aplicativo** (ou **Adicionar à tela inicial**).
- **iPhone (Safari):** toque em **Compartilhar** → **Adicionar à Tela de Início**.

Depois de instalado, abre em tela cheia como aplicativo nativo e funciona sem internet.

---

## Principais funcionalidades

- **Roteiro completo:** **14 categorias** e **77 perguntas** cobrindo os Dez Mandamentos, Preceitos da Igreja, Pecados Capitais, Deveres de Estado e Pecados Veniais.
- **Navegação por gestos e índice:** deslize para os lados (`‹ ›`) para trocar de etapa ou toque em *Mudar etapa* para saltar direto.
- **Busca instantânea:** filtre faltas e mandamentos em tempo real.
- **Notas e atalhos de frequência:** ao marcar um item, use `1×`, `2×`, `3×` ou `Várias vezes` (ou escreva uma observação curta).
- **Feedback de salvamento:** badge discreto `✓ Salvo neste aparelho` sempre que houver rascunho ativo.
- **Modo Confessionário com tela ativa:** usa Screen Wake Lock para manter a tela acesa durante a confissão; toque em cada item após declará-lo.
- **Ato de Contrição ajustável:** alterne com um toque entre as fórmulas **Breve** e **Tradicional**.
- **Modo Círio (Penumbra):** paleta escura *Hábito & Ouro Trigo* para leitura discreta em ambientes com pouca luz.
- **Guia do Penitente e 5 orações:** inclui os 5 passos da confissão, Oração antes do Exame, Ato de Contrição, Ação de Graças, Oração de Santo Tomás de Aquino e Salmo 50 (*Miserere*).
- **Tamanho de texto rápido (`A±`):** ajuste e salve a escala de leitura direto na tela inicial ou no menu de opções.
- **Modo Papel:** opção de imprimir ou salvar em PDF uma versão limpa em fundo branco.

---

## Atalhos de teclado (Desktop e iPad)

| Tecla | Ação |
| :--- | :--- |
| <kbd>→</kbd> | Avançar para a próxima etapa |
| <kbd>←</kbd> | Voltar para a etapa anterior |
| <kbd>/</kbd> | Focar no campo de busca |
| <kbd>Esc</kbd> | Fechar painéis flutuantes e orações |

---

## Desenvolvimento, build e testes

```bash
git clone https://github.com/daniloofrs/exame-consciencia.git
cd exame-consciencia

# Rodar a suíte de 35 testes (node:test)
node --test tests/web/*.test.js

# Recompilar o PWA em docs/ após editar o catálogo
node scripts/build-web.js
```

### Estrutura do repositório

```text
├── docs/              # PWA em produção no GitHub Pages (index.html, sw.js, manifest, screenshots/)
├── src/               # App React Native / Expo e catálogo litúrgico JSON
├── ExameConsciencia/  # App nativo iOS (Swift 6 e SwiftUI)
├── scripts/           # Build do PWA (build-web.js) e validação do projeto
├── tests/web/         # 35 testes automatizados com node:test
└── .github/workflows/ # CI para compilação do .ipa nativo
```

---

<details>
<summary><strong>Outras versões: React Native (Expo) e iOS nativo (SwiftUI)</strong></summary>

<br>

**React Native / Expo:**

```bash
npm install
npm start
```

**iOS nativo (`ExameConsciencia/`):**

- Construído em Swift 6 e SwiftUI, com proteção de arquivo `FileProtectionType.complete`.
- O workflow `.github/workflows/build-ios.yml` gera o projeto via XcodeGen, executa os testes unitários e produz o `.ipa` para instalação via AltStore, Sideloadly ou Xcode.

</details>

---

## Autor e licença

Feito por [@danilo.code](https://instagram.com/danilo.code) · Distribuído sob a licença [MIT](LICENSE).
