# Diretrizes Permanentes do Projeto — Exame de Consciência

## Regra Crítica: Zero Perda de Dados dos Usuários

Este aplicativo possui usuários ativos em produção. **Em nenhuma hipótese** uma atualização pode apagar, sobrescrever ou invalidar os dados salvos no aparelho do usuário (pecados marcados, notas, faltas pessoais, data da última confissão ou preferências).

1. **Catálogo imutável por ID (`src/data/examination_catalog.json` e `ExameConsciencia/Resources/examination_catalog.json`):**
   - **Nunca** remova ou renomeie o campo `id` de perguntas existentes (`cmd1_q1`, `prec_q1`, `cap_q1`, `dev_q1`, `ven_q1`, etc.).
   - É permitido apenas adicionar novas perguntas/categorias com novos `id`s ou ajustar o `text` mantendo o mesmo `id`.

2. **Contrato do `localStorage` (`scripts/build-web.js` → `docs/index.html`):**
   - **Nunca** renomeie, apague ou quebre o schema das chaves existentes:
     - `confession_draft`: `{ selected: string[], notes: Record<string, string>, custom: Array<{ id, text, categoryTitle, isCustom }> }`
     - `last_confession_date`: string ISO
     - `text_size_multiplier`: string numérica
     - `contrition_formula`: `'breve' | 'tradicional'`
     - `pwa_install_dismissed`: `'true'`
   - Qualquer evolução de schema futuro deve incluir migração retrocompatível automática no carregamento.
   - A única limpeza de dados permitida é a já existente na confirmação explícita de absolvição pelo próprio usuário (`confirmAbsolution()`).

3. **Service Worker (`docs/sw.js`):**
   - Ao atualizar `CACHE_NAME`, o Service Worker deve limpar exclusivamente entradas antigas do `Cache Storage`. **Nunca** limpe `localStorage`, `sessionStorage` ou `IndexedDB` durante `install`/`activate`.
