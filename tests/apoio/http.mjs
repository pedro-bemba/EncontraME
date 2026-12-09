// Cliente HTTP para os testes, como um browser: guarda o cookie da sessão e o código CSRF
// da última página com formulário, e envia-o nos POST.
export const COMPUTADOR = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

export function cliente(B, ua = COMPUTADOR) {
  const c = { cookie: '', token: '' };
  c.pedir = async (caminho, { method = 'GET', form, multipart } = {}) => {
    const headers = { 'user-agent': ua };
    if (c.cookie) headers.cookie = c.cookie;
    let body;
    if (multipart) {
      body = new FormData();
      body.append('_csrf', c.token);
      for (const [k, v] of Object.entries(multipart)) body.append(k, v);
    } else if (method !== 'GET') {
      body = new URLSearchParams({ _csrf: c.token, ...(form || {}) });
    }
    const r = await fetch(B + caminho, { method, redirect: 'manual', headers, body });
    const sc = r.headers.get('set-cookie');
    if (sc) c.cookie = sc.split(';')[0];
    const html = await r.text();
    const t = html.match(/name="_csrf" value="([^"]+)"/);
    if (t) c.token = t[1];
    return { status: r.status, local: r.headers.get('location'), html, h: r.headers };
  };
  return c;
}

export const alerta = (html) => (html.match(/role="(?:alert|status)">(?:<strong>)?([^<]*)/) || [])[1]?.trim();
