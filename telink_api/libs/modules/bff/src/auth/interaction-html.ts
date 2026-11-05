export function renderInteractionPage(uid: string, error?: string): string {
  const errHtml = error ? '<div class="error">' + escapeHtml(error) + '</div>' : '';
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Sign in - Telink</title><style>' +
    '*{box-sizing:border-box}body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:linear-gradient(135deg,#4A6CF7 0%,#2541B2 100%);min-height:100vh;display:flex;align-items:center;justify-content:center;padding:16px}' +
    '.card{background:#fff;border-radius:16px;padding:40px;width:100%;max-width:400px;box-shadow:0 20px 60px rgba(0,0,0,.2)}' +
    'h1{margin:0 0 8px;color:#0f172a;font-size:28px}.sub{margin:0 0 32px;color:#64748b;font-size:14px}' +
    'label{display:block;margin-bottom:6px;color:#334155;font-size:13px;font-weight:600}' +
    'input{width:100%;padding:12px 14px;border:1px solid #e2e8f0;border-radius:8px;font-size:15px;margin-bottom:16px;outline:none}' +
    'input:focus{border-color:#4A6CF7;box-shadow:0 0 0 3px rgba(74,108,247,.15)}' +
    'button{width:100%;padding:14px;border:0;border-radius:999px;background:#4A6CF7;color:#fff;font-size:15px;font-weight:600;cursor:pointer}' +
    'button:hover{background:#3851e0}.error{background:#fef2f2;color:#b91c1c;padding:12px;border-radius:8px;margin-bottom:16px;font-size:13px}' +
    '.footer{margin-top:24px;text-align:center;color:#94a3b8;font-size:12px}' +
    '</style></head><body><div class="card"><h1>Sign in</h1>' +
    '<p class="sub">Continue with your Telink account.</p>' + errHtml +
    '<form method="POST" action="/bff/auth/interact/' + escapeHtml(uid) + '">' +
    '<label for="identifier">Email or phone</label>' +
    '<input id="identifier" name="identifier" type="text" autofocus required autocomplete="username">' +
    '<label for="password">Password</label>' +
    '<input id="password" name="password" type="password" required autocomplete="current-password">' +
    '<button type="submit">Continue</button></form>' +
    '<p class="footer">All actions are logged and audited.</p></div></body></html>'
  );
}

export function renderTokenPage(tokens: {
  accessToken: string;
  refreshToken: string;
  sessionId: string;
  user: unknown;
  profile: unknown;
}): string {
  const u = tokens.user as { email?: string; phone?: string } | null;
  const email = u?.email ?? u?.phone ?? 'unknown';
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<title>BFF tokens - Telink</title><style>' +
    '*{box-sizing:border-box}body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;padding:32px;max-width:900px;margin:auto;background:#f8fafc;color:#0f172a}' +
    'h1{color:#0f172a;margin:0 0 8px}.ok{color:#22c55e}code{background:#e2e8f0;padding:2px 6px;border-radius:4px;font-size:12px}' +
    'pre{background:#1e293b;color:#e2e8f0;padding:16px;border-radius:8px;overflow-x:auto;font-size:12px;word-break:break-all;white-space:pre-wrap;margin:8px 0}' +
    '.copy{cursor:pointer;background:#4A6CF7;color:#fff;border:0;padding:8px 16px;border-radius:6px;font-weight:600;margin-bottom:16px}' +
    '.copy:hover{background:#3851e0}' +
    'label{display:block;margin-top:16px;font-weight:600;font-size:13px;text-transform:uppercase;color:#64748b;letter-spacing:.5px}' +
    '.warn{margin-top:32px;padding:12px;background:#fef3c7;border-radius:8px;color:#92400e;font-size:13px}' +
    '</style></head><body><h1><span class="ok">&#10003;</span> Authorization complete</h1>' +
    '<p>Tokens issued by the BFF. Copy and test with <code>GET /auth/me</code>.</p>' +
    '<label>Access token</label><pre id="at">' + escapeHtml(tokens.accessToken) + '</pre>' +
    '<button class="copy" onclick="navigator.clipboard.writeText(document.getElementById(\'at\').textContent)">Copy</button>' +
    '<label>Refresh token</label><pre id="rt">' + escapeHtml(tokens.refreshToken) + '</pre>' +
    '<button class="copy" onclick="navigator.clipboard.writeText(document.getElementById(\'rt\').textContent)">Copy</button>' +
    '<p style="margin-top:24px;color:#64748b;font-size:13px">Session: <code>' + escapeHtml(tokens.sessionId) + '</code><br>User: <code>' + escapeHtml(email) + '</code></p>' +
    '<div class="warn"><strong>Dev only.</strong> Tokens in HTML are visible in DevTools.</div>' +
    '</body></html>'
  );
}

export function renderErrorPage(code: string, description: string): string {
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>BFF error</title><style>' +
    'body{font-family:sans-serif;padding:40px;max-width:600px;margin:auto;color:#0f172a}h1{color:#dc2626}' +
    'code{background:#fee2e2;padding:2px 6px;border-radius:4px;color:#991b1b}' +
    '</style></head><body><h1>Authorization failed</h1>' +
    '<p><strong>Code:</strong> <code>' + escapeHtml(code) + '</code></p>' +
    '<p><strong>Description:</strong> ' + escapeHtml(description) + '</p>' +
    '<p><a href="/bff/auth/begin">Try again</a></p></body></html>'
  );
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, function (c) {
    if (c === '&') return '&amp;';
    if (c === '<') return '&lt;';
    if (c === '>') return '&gt;';
    if (c === '"') return '&quot;';
    return '&#39;';
  });
}