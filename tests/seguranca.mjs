// Segurança e páginas de erro: cabeçalhos, CSRF, pedidos enormes, XSS, SQL, travessia de pastas.
export const titulo = 'Segurança';

export default async function ({ B, dados, ok }) {
const EMAIL = dados.email, SENHA = dados.senha;
const pedir = async (caminho, { method = 'GET', body, headers = {}, cookie } = {}) => {
  const r = await fetch(B + caminho, { method, redirect: 'manual', body, headers: { ...headers, ...(cookie && { cookie }) } });
  return { status: r.status, h: r.headers, html: await r.text(), cookie: r.headers.get('set-cookie')?.split(';')[0], local: r.headers.get('location') };
};
const token = (html) => (html.match(/name="_csrf" value="([^"]+)"/) || [])[1];

// cabeçalhos
let r = await pedir('/');
const h = r.h;
ok('Content-Security-Policy', /default-src 'self'/.test(h.get('content-security-policy') || '') && /frame-ancestors 'none'/.test(h.get('content-security-policy')));
ok('X-Frame-Options: DENY (clickjacking)', h.get('x-frame-options') === 'DENY');
ok('X-Content-Type-Options: nosniff', h.get('x-content-type-options') === 'nosniff');
ok('Referrer-Policy', !!h.get('referrer-policy'));
ok('Permissions-Policy', !!h.get('permissions-policy'));
ok('sem X-Powered-By (não revela Express)', !h.get('x-powered-by'));
r = await pedir('/robots.txt'); ok('robots.txt esconde a área da polícia', r.status === 200 && /Disallow: \/admin/.test(r.html));
r = await pedir('/auth');
ok('cookie de sessão com nome próprio, HttpOnly e SameSite', /^encontra\.sid=/.test(r.cookie || '') && /HttpOnly/i.test(r.h.get('set-cookie')) && /SameSite=Lax/i.test(r.h.get('set-cookie')), r.h.get('set-cookie')?.split(';').slice(1).join(';'));
ok('páginas de entrada sem cache (no-store)', r.h.get('cache-control') === 'no-store');

// CSRF
const sessao = r.cookie, codigo = token(r.html);
ok('formulário traz código CSRF', !!codigo);
r = await pedir('/auth/entrar', { method: 'POST', cookie: sessao, headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'telefone=923000000&senha=x' });
ok('POST sem código CSRF recusado (403)', r.status === 403);
ok('…com página de erro própria', /Acesso recusado/.test(r.html) && /formulário expirou/.test(r.html));
r = await pedir('/auth/entrar', { method: 'POST', cookie: sessao, headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `_csrf=${'0'.repeat(64)}&telefone=923000000&senha=x` });
ok('POST com código errado recusado (403)', r.status === 403);
r = await pedir('/auth/entrar', { method: 'POST', cookie: sessao, headers: { 'content-type': 'application/x-www-form-urlencoded', origin: 'https://site-mau.example' }, body: `_csrf=${codigo}&telefone=923000000&senha=x` });
ok('POST vindo de outro site recusado mesmo com código (403)', r.status === 403);
r = await pedir('/auth/sair', { method: 'POST', cookie: sessao, headers: { 'content-type': 'multipart/form-data; boundary=x' }, body: '--x--\r\n' });
ok('multipart sem código fora do reporte recusado', r.status === 403);
r = await pedir('/auth/entrar', { method: 'POST', cookie: sessao, headers: { 'content-type': 'application/x-www-form-urlencoded', origin: B }, body: `_csrf=${codigo}&telefone=923000000&senha=errada-1` });
ok('POST legítimo (mesmo site, código certo) passa', r.status === 401, `${r.status}`);

// pedidos enormes
r = await pedir('/auth/entrar', { method: 'POST', cookie: sessao, headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `_csrf=${codigo}&x=${'a'.repeat(200000)}` });
ok('corpo enorme recusado (413) com página própria', r.status === 413 && /demasiado grande/.test(r.html), `${r.status}`);

// páginas de erro
r = await pedir('/nao-existe');
ok('404 com página própria', r.status === 404 && /Página não encontrada/.test(r.html) && /Ver desaparecidos/.test(r.html) && /class="nav"/.test(r.html));
r = await pedir('/pessoas/99999999');
ok('pessoa inexistente: 404 com página própria', r.status === 404 && /Página não encontrada/.test(r.html));
r = await pedir('/api/nao-existe');
ok('API: 404 em JSON', r.status === 404 && r.h.get('content-type').includes('json') && JSON.parse(r.html).erro);
r = await pedir('/css/nao-existe.css');
ok('ficheiro estático inexistente: 404', r.status === 404);

// pré-visualização ao partilhar a página de uma pessoa
r = await pedir(`/pessoas/${dados.pessoa}`);
ok('página da pessoa com pré-visualização para partilhar (Open Graph)', /property="og:title" content="Desaparecido\(a\): Caso E2E Admin"/.test(r.html) && /property="og:image" content="http[^"]+\/fotos\//.test(r.html));
ok('…sem o telefone de quem reportou', !/og:description[^>]*999/.test(r.html));

// área da polícia: 404 e 400 com o layout da polícia
r = await pedir('/admin/entrar'); let ad = r.cookie, cod = token(r.html);
r = await pedir('/admin/entrar', { method: 'POST', cookie: ad, headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'seg' }, body: new URLSearchParams({ _csrf: cod, email: EMAIL, senha: SENHA }).toString() });
ad = r.cookie || ad;
ok('agente de teste entra', r.status === 302 && r.local === '/admin', `${r.status} ${r.local}`);
r = await pedir('/admin/nao-existe', { cookie: ad, headers: { 'user-agent': 'seg' } });
ok('404 na área da polícia com o layout da polícia', r.status === 404 && /Voltar à área da polícia/.test(r.html) && /admin-entrar/.test(r.html));
ok('área da polícia sem cache (no-store)', r.h.get('cache-control') === 'no-store');
r = await pedir('/admin?estado=inventado', { cookie: ad, headers: { 'user-agent': 'seg' } });
ok('400 com mensagem e página própria', r.status === 400 && /Estado inválido/.test(r.html) && /Pedido inválido/.test(r.html));

// XSS refletido: texto de pesquisa não é interpretado
r = await pedir('/?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E');
ok('pesquisa com <script> é escapada', !r.html.includes('<script>alert(1)') && r.html.includes('&lt;script&gt;'));
// injeção de SQL na pesquisa
r = await pedir("/api/pessoas?q=%27%20or%201%3D1%20--%20&provincia=1%20or%201%3D1");
ok("pesquisa com ' or 1=1 não devolve tudo nem dá erro", r.status === 200 && JSON.parse(r.html).length === 0, `${r.status} ${r.html.slice(0, 40)}`);
// travessia de pastas nas fotos
r = await pedir('/fotos/..%2F..%2F..%2F.env');
ok('travessia de pastas em /fotos bloqueada', r.status === 404 || r.status === 403, `${r.status}`);
r = await pedir('/fotos/../../.env');
ok('travessia de pastas (sem codificar) bloqueada', r.status === 404 && !/SESSION_SECRET/.test(r.html));

}
