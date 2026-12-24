# Contador Anônimo (Cloudflare Worker + KV)

Conta **apenas quantos aparelhos únicos** já abriram o aplicativo, sem cookies, sem IP salvo, sem serviços de analytics de terceiros e **sem perder nenhum dado** de quem já usa o PWA no GitHub Pages.

## Passo a passo (pelo navegador, sem cartão de crédito)

### 1. Criar conta grátis na Cloudflare
1. Acesse [dash.cloudflare.com](https://dash.cloudflare.com/sign-up) e crie uma conta gratuita (não pede cartão).
2. Confirme seu e-mail.

### 2. Criar o armazenamento KV
1. No menu lateral, vá em **Storage & Databases → KV**.
2. Clique em **Create a namespace**.
3. Dê o nome `exame-usage` e clique em **Add**.

### 3. Criar o Worker
1. No menu lateral, vá em **Workers & Pages → Overview**.
2. Clique em **Create → Create Worker**.
3. Dê o nome `exame-consciencia-contador` e clique em **Deploy**.
4. Clique em **Edit code**.
5. Apague tudo que estiver lá, cole o conteúdo de [`index.js`](./index.js) e clique em **Deploy**.

### 4. Ligar o KV e definir a senha do painel
1. Volte na página do Worker e abra **Settings**.
2. Em **Bindings → Add binding → KV namespace**:
   - **Variable name:** `USAGE_KV` *(exatamente assim)*
   - **KV namespace:** selecione `exame-usage`
   - Salve.
3. Em **Variables and Secrets → Add**:
   - **Type:** `Secret`
   - **Variable name:** `DASHBOARD_KEY` *(exatamente assim)*
   - **Value:** crie uma senha forte só sua para abrir o painel
   - Salve / Deploy.

### 5. Ligar o Worker ao aplicativo
1. Copie a URL pública do seu Worker (aparece no topo da página, ex.: `https://exame-consciencia-contador.seu-nome.workers.dev`).
2. Abra `scripts/build-web.js` e cole essa URL na linha:
   ```js
   const USAGE_COUNTER_URL = 'https://exame-consciencia-contador.seu-nome.workers.dev';
   ```
3. Recompile o PWA e envie para o GitHub:
   ```powershell
   node scripts/build-web.js
   node --test tests/web/*.test.js
   git add scripts/build-web.js docs/index.html
   git commit -m "chore: enable anonymous unique device counter"
   git push origin main
   ```

### 6. Ver o seu painel
Acesse no navegador:
```
https://exame-consciencia-contador.seu-nome.workers.dev/dashboard
```
Digite a senha definida em `DASHBOARD_KEY`. Você verá:
- **Total de aparelhos únicos**
- **Novos hoje (UTC)**
- **Tabela dos últimos 30 dias**

---

## Como funciona a privacidade
- O app envia apenas `POST /hit` **sem corpo** (zero pecados, zero notas, zero datas, zero identificação pessoal).
- Cada aparelho guarda uma flag local opcional (`usage_counted_v1 = "true"`) após o envio bem-sucedido, garantindo contagem de **1 vez por aparelho**.
- Se o usuário estiver offline, o app não gera erro e tenta novamente na próxima abertura com internet.
- O site continua 100% em `https://daniloofrs.github.io/exame-consciencia/` — zero perda de dados de quem já usa.
