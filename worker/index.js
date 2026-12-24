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

function todayKey() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `day:${y}-${m}-${d}`;
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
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
  const totalRaw = await env.USAGE_KV.get('total');
  const total = Number(totalRaw || 0);

  const list = await env.USAGE_KV.list({ prefix: 'day:' });
  const dailyKeys = list.keys.map((k) => k.name).sort().reverse().slice(0, 30);
  const rows = [];
  for (const k of dailyKeys) {
    const val = Number((await env.USAGE_KV.get(k)) || 0);
    rows.push({ date: k.replace('day:', ''), count: val });
  }
  const todayVal = Number((await env.USAGE_KV.get(todayKey())) || 0);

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
        if (reqOrigin && reqOrigin !== allowedOrigin) {
          return new Response(null, { status: 403 });
        }
        return new Response(null, { status: 204, headers: corsHeaders(allowedOrigin) });
      }
      if (request.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405 });
      }
      if (reqOrigin && reqOrigin !== allowedOrigin) {
        return new Response('Forbidden', { status: 403 });
      }
      if (!env.USAGE_KV) {
        return new Response('KV not bound', { status: 500 });
      }

      const [totalRaw, dayRaw] = await Promise.all([
        env.USAGE_KV.get('total'),
        env.USAGE_KV.get(todayKey()),
      ]);
      const nextTotal = String(Number(totalRaw || 0) + 1);
      const nextDay = String(Number(dayRaw || 0) + 1);

      await Promise.all([
        env.USAGE_KV.put('total', nextTotal),
        env.USAGE_KV.put(todayKey(), nextDay),
      ]);

      return new Response(null, { status: 204, headers: corsHeaders(allowedOrigin) });
    }

    if (url.pathname === '/dashboard') {
      if (!env.DASHBOARD_KEY) {
        return new Response('Configure a Secret DASHBOARD_KEY no Worker.', { status: 500 });
      }
      if (request.method === 'GET') {
        const auth = request.headers.get('Authorization') || '';
        if (auth.startsWith('Bearer ') && safeEqual(auth.slice(7), env.DASHBOARD_KEY)) {
          return renderDashboard(env);
        }
        return loginPage('');
      }
      if (request.method === 'POST') {
        const form = await request.formData();
        const key = String(form.get('key') || '');
        if (!safeEqual(key, env.DASHBOARD_KEY)) {
          return loginPage('Senha incorreta.');
        }
        return renderDashboard(env);
      }
      return new Response('Method Not Allowed', { status: 405 });
    }

    return new Response('Not Found', { status: 404 });
  },
};
