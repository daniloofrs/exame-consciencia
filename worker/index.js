/**
 * Contador anônimo de aparelhos únicos — Exame de Consciência
 *
 * - Zero cookies, zero IP armazenado, zero pecados/notas/datas enviados.
 * - Recebe apenas POST /hit (corpo vazio) e soma +1 no Cloudflare KV.
 * - Entrega GET/POST /dashboard protegido por senha (Secret: DASHBOARD_KEY).
 *
 * Bindings esperados no Worker:
 *   - KV Namespace: USAGE_KV
 *   - Secret: DASHBOARD_KEY (senha do painel)
 *   - Env var opcional: ALLOWED_ORIGIN (padrão: https://daniloofrs.github.io)
 */

const DEFAULT_ORIGIN = 'https://daniloofrs.github.io';

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function dayKeyForDate(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `day:${y}-${m}-${d}`;
}

function todayKey() {
  return dayKeyForDate(new Date());
}

async function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') {
    return false;
  }
  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  if (typeof crypto.subtle.timingSafeEqual === 'function') {
    return crypto.subtle.timingSafeEqual(hashA, hashB);
  }
  const viewA = new Uint8Array(hashA);
  const viewB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < viewA.length; i++) {
    diff |= viewA[i] ^ viewB[i];
  }
  return diff === 0;
}

function pageShell(title, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title>${escapeHtml(title)}</title>
  <style>
    :root {
      --bg: #EFE7DA;
      --surface: #F8F3EB;
      --ink: #2B2118;
      --muted: #6C5D4F;
      --gold: #785720;
      --border: #D9CCB8;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
      background: var(--bg);
      color: var(--ink);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .card {
      width: 100%;
      max-width: 440px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 28px 24px;
    }
    .rubric {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--gold);
      margin-bottom: 6px;
    }
    h1 {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 22px;
      margin: 0 0 18px 0;
    }
    .big-num {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 56px;
      font-weight: 700;
      line-height: 1;
      color: var(--ink);
      margin: 8px 0 4px 0;
    }
    .sub { font-size: 13px; color: var(--muted); }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 20px;
      font-size: 13px;
    }
    th, td {
      text-align: left;
      padding: 8px 4px;
      border-bottom: 1px solid var(--border);
    }
    th:last-child, td:last-child { text-align: right; }
    input[type="password"] {
      width: 100%;
      min-height: 44px;
      padding: 10px 14px;
      font-size: 16px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: #FFFDF9;
      color: var(--ink);
      margin-bottom: 12px;
    }
    button {
      width: 100%;
      min-height: 44px;
      border: none;
      border-radius: 10px;
      background: var(--ink);
      color: var(--surface);
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
    }
    .err { color: #8B2626; font-size: 13px; margin: 0 0 12px 0; }
    .note { margin-top: 18px; font-size: 12px; color: var(--muted); line-height: 1.5; }
  </style>
</head>
<body>
  <main class="card">${bodyHtml}</main>
</body>
</html>`;
}

function loginPage(errorMsg) {
  return new Response(
    pageShell(
      'Painel — Exame de Consciência',
      `<div class="rubric">USO ANÔNIMO</div>
       <h1>Exame de Consciência</h1>
       ${errorMsg ? `<p class="err">${escapeHtml(errorMsg)}</p>` : ''}
       <form method="POST" action="/dashboard">
         <input type="password" name="key" placeholder="Senha do painel" autocomplete="current-password" required>
         <button type="submit">Entrar</button>
       </form>
       <p class="note">Nenhum dado pessoal, pecado, nota ou IP é armazenado.</p>`
    ),
    {
      status: errorMsg ? 401 : 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    }
  );
}

async function renderDashboard(env) {
  const now = new Date();
  const dailyKeys = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    dailyKeys.push(dayKeyForDate(d));
  }

  const [totalRaw, ...dailyRaws] = await Promise.all([
    env.USAGE_KV.get('total'),
    ...dailyKeys.map((k) => env.USAGE_KV.get(k)),
  ]);
  const total = Number(totalRaw || 0);
  const todayVal = Number(dailyRaws[0] || 0);
  const rows = dailyKeys
    .map((k, i) => ({ date: k.replace('day:', ''), count: Number(dailyRaws[i] || 0) }))
    .filter((r) => r.count > 0);

  const tableHtml = rows.length
    ? `<table>
         <thead><tr><th>Data (UTC)</th><th>Novos aparelhos</th></tr></thead>
         <tbody>
           ${rows.map((r) => `<tr><td>${escapeHtml(r.date)}</td><td>${r.count}</td></tr>`).join('')}
         </tbody>
       </table>`
    : `<p class="note">Ainda não há registros diários.</p>`;

  return new Response(
    pageShell(
      'Painel — Exame de Consciência',
      `<div class="rubric">USO ANÔNIMO</div>
       <h1>Aparelhos únicos</h1>
       <div class="big-num">${total.toLocaleString('pt-BR')}</div>
       <div class="sub">Hoje (UTC): <strong>${todayVal.toLocaleString('pt-BR')}</strong></div>
       ${tableHtml}
       <p class="note">Cada aparelho envia apenas um +1 anônimo na primeira abertura online. Sem cookies, sem IP salvo e sem conteúdo do exame.</p>`
    ),
    {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    }
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const allowedOrigin = env.ALLOWED_ORIGIN || DEFAULT_ORIGIN;
    const reqOrigin = request.headers.get('Origin') || '';

    if (url.pathname === '/hit') {
      if (request.method === 'OPTIONS') {
        if (reqOrigin !== allowedOrigin) {
          return new Response(null, { status: 403 });
        }
        return new Response(null, { status: 204, headers: corsHeaders(allowedOrigin) });
      }
      if (request.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405 });
      }
      if (reqOrigin !== allowedOrigin) {
        return new Response('Forbidden', { status: 403 });
      }
      if (!env.USAGE_KV) {
        return new Response('KV not bound', { status: 500 });
      }

      const keyToday = todayKey();
      try {
        // Note: Cloudflare KV caps writes to 1/sec per key. For sustained burst counts, migrate to a Durable Object.
        const [totalRaw, dayRaw] = await Promise.all([
          env.USAGE_KV.get('total'),
          env.USAGE_KV.get(keyToday),
        ]);
        const nextTotal = String(Number(totalRaw || 0) + 1);
        const nextDay = String(Number(dayRaw || 0) + 1);

        await Promise.all([
          env.USAGE_KV.put('total', nextTotal),
          env.USAGE_KV.put(keyToday, nextDay),
        ]);
      } catch (err) {
        return new Response(null, { status: 202, headers: corsHeaders(allowedOrigin) });
      }

      return new Response(null, { status: 204, headers: corsHeaders(allowedOrigin) });
    }

    if (url.pathname === '/dashboard') {
      if (!env.DASHBOARD_KEY) {
        return new Response('Configure a Secret DASHBOARD_KEY no Worker.', { status: 500 });
      }
      if (request.method === 'GET') {
        const auth = request.headers.get('Authorization') || '';
        if (auth.startsWith('Bearer ') && (await safeEqual(auth.slice(7), env.DASHBOARD_KEY))) {
          return renderDashboard(env);
        }
        return loginPage('');
      }
      if (request.method === 'POST') {
        let form;
        try {
          form = await request.formData();
        } catch (err) {
          return new Response('Bad Request', { status: 400 });
        }
        const key = String(form.get('key') || '');
        if (!(await safeEqual(key, env.DASHBOARD_KEY))) {
          return loginPage('Senha incorreta.');
        }
        return renderDashboard(env);
      }
      return new Response('Method Not Allowed', { status: 405 });
    }

    return new Response('Not Found', { status: 404 });
  },
};
