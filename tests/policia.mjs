// Área da polícia: acesso, painel, casos, perfil, palavra-passe, sessões e só computadores.
export const titulo = 'Polícia';
const UA = 'Mozilla/5.0 (X11; Linux x86_64) teste-e2e';

export default async function ({ B, dados: d, ok }) {

function cliente(ua = UA) {
  const c = { cookie: '', ua };
  c.token = '';
  c.pedir = async (caminho, { method = 'GET', form, ua: outro, semToken } = {}) => {
    // como um browser: o código vem de uma página com formulário desta sessão
    if (method !== 'GET' && !semToken) await c.pedir('/admin/entrar');
    const h = { 'user-agent': outro || c.ua };
    if (c.cookie) h.cookie = c.cookie;
    const corpo = form ? new URLSearchParams(semToken ? form : { _csrf: c.token, ...form }) : (semToken ? undefined : new URLSearchParams({ _csrf: c.token }));
    const r = await fetch(B + caminho, { method, redirect: 'manual', headers: h, body: method === 'GET' ? undefined : corpo });
    const sc = r.headers.get('set-cookie'); if (sc) c.cookie = sc.split(';')[0];
    const html = await r.text(); const m = html.match(/name="_csrf" value="([^"]+)"/); if (m) c.token = m[1];
    return { status: r.status, local: r.headers.get('location'), html, tipo: r.headers.get('content-type') };
  };
  c.entrar = (senha = d.senha) => c.pedir('/admin/entrar', { method: 'POST', form: { email: d.email, senha } });
  return c;
}
const alerta = (h) => (h.match(/role="(?:alert|status)">(?:<strong>)?([^<]*)/) || [])[1]?.trim();
const estadoDoCaso = (h) => (h.match(new RegExp(`id="caso-${d.caso}"[\\s\\S]*?class="estado estado--([a-z-]+)"`)) || [])[1];

let a = cliente(), r;
// acesso
r = await a.pedir('/admin'); ok('painel sem sessão manda entrar', r.status === 302 && r.local === '/admin/entrar', r.local);
r = await a.pedir('/admin/perfil'); ok('perfil sem sessão manda entrar', r.status === 302);
r = await a.pedir('/admin/registos'); ok('registos sem sessão manda entrar', r.status === 302);
r = await a.pedir(`/admin/casos/${d.caso}`, { method: 'POST', form: { estado: 'resolvido' } }); ok('alterar caso sem sessão recusado', r.status === 302);
r = await a.pedir('/admin/entrar'); ok('página de entrada', r.status === 200);

// login
r = await a.entrar('errada-errada-1'); ok('palavra-passe errada recusada', r.status === 401, alerta(r.html));
r = await a.pedir('/admin/entrar', { method: 'POST', form: { email: 'nao-existe@teste.local', senha: 'qualquer-coisa' } });
ok('email inexistente recusado com a mesma mensagem', r.status === 401 && alerta(r.html) === 'Credenciais incorretas.', alerta(r.html));
r = await a.pedir('/admin/entrar', { method: 'POST', form: { email: ` ${d.email.toUpperCase()} `, senha: d.senha } });
ok('entrar (email com maiúsculas e espaços)', r.status === 302 && r.local === '/admin', r.local);

// painel e filtros
for (const e of ['em andamento', 'resolvido', 'cancelado', 'falsamente reportado', 'arquivado']) {
  r = await a.pedir(`/admin?estado=${encodeURIComponent(e)}`); ok(`painel: ${e}`, r.status === 200);
}
r = await a.pedir('/admin?estado=inventado'); ok('estado inventado não dá erro 500', r.status < 500, `${r.status} ${r.html.slice(0, 50)}`);
r = await a.pedir('/admin?q=E2E+Admin'); ok('pesquisa por nome encontra o caso', r.html.includes(`caso-${d.caso}`));
r = await a.pedir('/admin?q=E2E+Admin&provincia=13'); ok('filtro por província', r.html.includes(`caso-${d.caso}`));
r = await a.pedir('/admin?q=E2E+Admin&provincia=2'); ok('filtro por outra província exclui o caso', !r.html.includes(`caso-${d.caso}`));
r = await a.pedir('/admin?q[]=x&provincia[]=1'); ok('parâmetros em lista não dão erro 500', r.status < 500, String(r.status));

// mudar estado
r = await a.pedir(`/admin/casos/${d.caso}`, { method: 'POST', form: { estado: 'resolvido', observacao: 'Encontrada (E2E)', voltar: 'em andamento' } });
ok('mudar estado', r.status === 302, r.local);
r = await a.pedir('/admin?estado=resolvido&q=E2E+Admin'); ok('caso aparece como resolvido', estadoDoCaso(r.html) === 'resolvido', estadoDoCaso(r.html));
ok('aviso de sucesso mostrado', /atualizado para/.test(alerta(r.html) || r.html.match(/class="aviso"[^>]*>([^<]*)/)?.[1] || ''));
ok('observação e agente mostrados', r.html.includes('Encontrada (E2E)') && r.html.includes('Agente E2E'));
r = await a.pedir(`/admin/casos/${d.caso}`, { method: 'POST', form: { estado: 'inventado' } }); ok('estado inválido recusado', r.status === 400, `${r.status}`);
r = await a.pedir('/admin/casos/99999999', { method: 'POST', form: { estado: 'resolvido' } }); ok('caso inexistente dá 404', r.status === 404, `${r.status}`);
r = await a.pedir(`/admin/casos/${d.caso}`, { method: 'POST', form: { estado: 'resolvido', observacao: 'x'.repeat(70000) } });
ok('observação gigante recusada (sem 500)', r.status === 400 || r.status === 413, `${r.status}`);
r = await a.pedir(`/admin/casos/${d.caso}`, { method: 'POST', form: { estado: 'resolvido', observacao: 'x'.repeat(3000) } });
ok('observação acima de 2000 caracteres recusada', r.status === 400, `${r.status}`);
r = await a.pedir(`/admin/casos/${d.caso}`, { method: 'POST', form: { estado: 'em andamento', voltar: 'https://site-mau.example' } });
ok('"voltar" não redireciona para fora', r.status === 302 && r.local.startsWith('/admin'), r.local);

// perfil e registos
r = await a.pedir('/admin/perfil'); ok('perfil', r.status === 200 && r.html.includes('E2E-TESTE'));
r = await a.pedir('/admin/registos'); ok('registos', r.status === 200);
r = await a.pedir('/admin/registos?gravidade=critico&tipo=login_falhou'); ok('registos com filtros', r.status === 200);
r = await a.pedir('/admin/registos?gravidade=<script>&tipo=nada'); ok('filtros inválidos ignorados', r.status === 200 && !r.html.includes('<script>'));

// sessão roubada: o mesmo cookie noutro browser
const ladrao = cliente('Outro browser'); ladrao.cookie = a.cookie;
r = await ladrao.pedir('/admin'); ok('cookie usado noutro browser encerra a sessão', r.status === 302 && r.local.includes('motivo=sessao'), r.local);
r = await a.pedir('/admin'); ok('…e o dono também tem de voltar a entrar', r.status === 302);

// alterar palavra-passe
await a.entrar();
r = await a.pedir('/admin/perfil/senha', { method: 'POST', form: { atual: d.senha, nova: 'curta', confirmacao: 'curta' } });
ok('nova palavra-passe curta recusada', r.status === 400, alerta(r.html));
r = await a.pedir('/admin/perfil/senha', { method: 'POST', form: { atual: d.senha, nova: 'nova-senha-e2e-123', confirmacao: 'outra-coisa-123' } });
ok('confirmação diferente recusada', r.status === 400, alerta(r.html));
const nova = 'nova-senha-e2e-123';
const antes = a.cookie;
r = await a.pedir('/admin/perfil/senha', { method: 'POST', form: { atual: d.senha, nova, confirmacao: nova } });
ok('palavra-passe alterada', r.status === 302 && r.local === '/admin/perfil', r.local);
ok('…com nova sessão', a.cookie !== antes);
const velho = cliente(); velho.cookie = antes;
r = await velho.pedir('/admin'); ok('…o cookie antigo deixou de servir', r.status === 302);
const b = cliente();
r = await b.entrar(); ok('a palavra-passe antiga já não entra', r.status === 401);
r = await b.entrar(nova); ok('a nova entra', r.status === 302);

// palavra-passe atual errada 3 vezes no perfil
for (let i = 1; i <= 3; i++) r = await b.pedir('/admin/perfil/senha', { method: 'POST', form: { atual: 'errada-' + i, nova: 'outra-senha-longa-1', confirmacao: 'outra-senha-longa-1' } });
ok('3 palavras-passe atuais erradas encerram a sessão', r.status === 302 && r.local.includes('motivo=sessao'), `${r.status} ${r.local}`);

// sair
const c = cliente(); await c.entrar(nova);
r = await c.pedir('/auth/sair', { method: 'POST' }); ok('sair leva à entrada da polícia', r.status === 302 && r.local === '/admin/entrar', r.local);
r = await c.pedir('/admin'); ok('…e a sessão acabou', r.status === 302);


// só computadores
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const TABLET = 'Mozilla/5.0 (Linux; Android 13; SM-X200) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
for (const [nome, ua] of [['iPhone', IPHONE], ['Android', ANDROID], ['tablet Android', TABLET]]) {
  r = await cliente(ua).pedir('/admin/entrar');
  ok(`${nome}: entrada da polícia recusada com aviso`, r.status === 403 && /Use um computador/.test(r.html), `${r.status}`);
}
r = await fetch(`${B}/admin`, { redirect: 'manual', headers: { 'user-agent': UA, 'sec-ch-ua-mobile': '?1' } });
ok('"versão para computador" do Chrome no telemóvel recusada', r.status === 403);
r = await cliente(IPHONE).pedir('/admin/computador'); ok('página de aviso abre no telemóvel', r.status === 200 && /Ir para o site público/.test(r.html));
r = await cliente(IPHONE).pedir('/'); ok('site público continua a abrir no telemóvel', r.status === 200);
// mesmo com um código CSRF válido (obtido num computador), o envio a partir do telemóvel é recusado
const tel = cliente();
r = await tel.pedir('/admin/entrar', { method: 'POST', form: { email: d.email, senha: nova }, ua: IPHONE });
ok('entrar pelo telemóvel com a senha certa é recusado', r.status === 403 && /Use um computador/.test(r.html), `${r.status}`);
const comp = cliente(); await comp.entrar(nova);
r = await comp.pedir('/admin/registos?tipo=acesso_movel');
ok('…e a tentativa fica nos registos de segurança', r.html.includes('Acesso recusado (telemóvel ou tablet)') && r.html.includes(d.email));
r = await comp.pedir('/admin'); ok('no computador o painel abre', r.status === 200);

// bloqueio após tentativas falhadas (o mesmo IP)
const e = cliente();
for (let i = 0; i < 5; i++) r = await e.entrar('errada-' + i);
r = await e.entrar(nova); ok('depois de 5 falhas o IP fica bloqueado, mesmo com a senha certa', r.status === 429, `${r.status} ${alerta(r.html)}`);

}
