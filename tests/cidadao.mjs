import { createRequire } from 'node:module';
const sharp = createRequire(import.meta.url)('sharp');
// Lado do cidadão: criar conta, entrar, reportar um desaparecimento, ver a página da pessoa.
export const titulo = 'Cidadão';
// uma foto pequena, válida
const PNG = await sharp({ create: { width: 64, height: 64, channels: 3, background: '#557799' } }).png().toBuffer();

export default async function ({ B, ok }) {
let cookie = '';

let token = '';
const lerToken = (html) => { const m = html.match(/name="_csrf" value="([^"]+)"/); if (m) token = m[1]; };
// como um browser: o código vem da página com o formulário
async function obterToken() {
  let r = await pedir('/auth', { semToken: true });
  if (r.status === 302) r = await pedir('/', { semToken: true });
}
async function pedir(caminho, { method = 'GET', form, multipart, semToken, headers = {} } = {}) {
  if (method !== 'GET' && !semToken) await obterToken();
  const opts = { method, redirect: 'manual', headers: { ...headers } };
  if (cookie) opts.headers.cookie = cookie;
  if (form || (method !== 'GET' && !multipart)) { opts.body = new URLSearchParams(semToken ? (form || {}) : { _csrf: token, ...(form || {}) }); }
  if (multipart) { const fd = new FormData(); if (!semToken) fd.append('_csrf', token); for (const [k, v] of Object.entries(multipart)) fd.append(k, v); opts.body = fd; }
  const r = await fetch(B + caminho, opts);
  const sc = r.headers.get('set-cookie');
  if (sc) cookie = sc.split(';')[0];
  const html = await r.text(); lerToken(html);
  return { status: r.status, local: r.headers.get('location'), html, h: r.headers };
}
const alerta = (html) => (html.match(/role="alert">(?:<strong>)?([^<]*)/) || [])[1];
const foto = (buf, tipo = 'image/png', nome = 'f.png') => new File([buf], nome, { type: tipo });
const png = PNG;

// páginas públicas
let r = await pedir('/'); ok('página inicial', r.status === 200);
r = await pedir('/auth'); ok('página de entrada', r.status === 200);
r = await pedir('/pessoas/999999'); ok('pessoa inexistente dá 404', r.status === 404);
r = await pedir('/api/pessoas?q=a'); ok('API de pesquisa', r.status === 200 && Array.isArray(JSON.parse(r.html)));

// registo: validações
const base = { nome_completo: 'Teste E2E', telefone: '999 000 111', senha: 'senha-teste-123', aniversario: '1990-05-05', provincia: '13' };
const tenta = async (nome, extra, esperado = 400) => {
  const r = await pedir('/auth/registar', { method: 'POST', form: { ...base, ...extra } });
  ok(nome, r.status === esperado, `${r.status} ${alerta(r.html) || ''}`);
  if (r.status === 302) await pedir('/auth/sair', { method: 'POST' });
  return r;
};
await tenta('registo sem nome recusado', { nome_completo: '' });
await tenta('palavra-passe curta recusada', { senha: 'curta' });
await tenta('província inexistente recusada', { provincia: '9999' });
await tenta('nascimento no futuro recusado', { aniversario: '2999-01-01' });
await tenta('telefone inválido recusado', { telefone: '12345' });
await tenta('email inválido recusado', { email: 'nao-e-email' });
r = await tenta('nome demasiado longo recusado', { nome_completo: 'x'.repeat(200) });
r = await tenta('erro mantém o que foi escrito', { telefone: '12345' });
ok('  …nome e província repostos, palavra-passe não', /value="Teste E2E"/.test(r.html) && /value="13" selected/.test(r.html) && !/senha-teste-123/.test(r.html));

// reportar sem sessão → entrar → criar conta → volta ao reporte
r = await pedir('/reportar'); ok('reportar sem sessão manda entrar', r.status === 302 && r.local === '/auth', r.local);
r = await pedir('/auth/registar', { method: 'POST', form: base });
ok('registo válido volta ao reporte', r.status === 302 && r.local === '/reportar', r.local);
r = await pedir('/auth/sair', { method: 'POST' }); ok('sair', r.status === 302 && r.local === '/');
r = await pedir('/reportar'); ok('depois de sair, reportar volta a pedir login', r.status === 302);

await tenta('mesmo número noutro formato recusado como duplicado', { telefone: '+244999000111' });

// entrar com o número escrito de várias formas
r = await pedir('/auth/entrar', { method: 'POST', form: { telefone: '999000111', senha: 'errada-123' } });
ok('palavra-passe errada recusada', r.status === 401, alerta(r.html));
ok('  …o telefone escrito fica no formulário', /value="999000111"/.test(r.html));
for (const forma of ['999 000 111', '+244 999 000 111', '00244999000111']) {
  r = await pedir('/auth/entrar', { method: 'POST', form: { telefone: forma, senha: base.senha } });
  ok(`entrar com "${forma}"`, r.status === 302, `${r.status} ${alerta(r.html) || r.local}`);
  if (forma !== '00244999000111') await pedir('/auth/sair', { method: 'POST' });
}

// cidadão não entra na área da polícia
r = await pedir('/admin'); ok('cidadão não acede ao painel da polícia', r.status === 302 && r.local === '/admin/entrar');

// reportar: validações
r = await pedir('/reportar'); ok('formulário de reporte', r.status === 200 && (r.html.match(/data-local/g) || []).length === 3);
const rep = { nome: 'Pessoa', sobrenome: 'E2E', aniversario: '2001-02-03', provincia: '13', municipio: '', bairro: '', relacao: 'familia', consentimento: 'sim', descricao: 'Teste' };
r = await pedir('/reportar', { method: 'POST', multipart: { ...rep } });
ok('sem foto recusado', r.status === 400, alerta(r.html));
r = await pedir('/reportar', { method: 'POST', multipart: { ...rep, foto: foto(Buffer.from('isto não é imagem'), 'image/png') } });
ok('ficheiro que não é imagem recusado', r.status === 400, alerta(r.html));
r = await pedir('/reportar', { method: 'POST', multipart: { ...rep, foto: foto(Buffer.alloc(2.5 * 1024 * 1024, 1)) } });
ok('foto com mais de 2 MB recusada', r.status === 400, alerta(r.html));
r = await pedir('/reportar', { method: 'POST', multipart: { ...rep, consentimento: '', foto: foto(png) } });
ok('sem consentimento recusado', r.status === 400, alerta(r.html));
r = await pedir('/reportar', { method: 'POST', multipart: { ...rep, aniversario: '2999-01-01', foto: foto(png) } });
ok('nascimento no futuro recusado', r.status === 400, alerta(r.html));
r = await pedir('/reportar', { method: 'POST', multipart: { ...rep, municipio: '15', foto: foto(png) } });
ok('município de outra província recusado', r.status === 400, alerta(r.html));
ok('o formulário mantém os dados após erro', /value="Pessoa"/.test(r.html));
r = await pedir('/reportar', { method: 'POST', multipart: { ...rep, nome: 'x'.repeat(150), foto: foto(png) } });
ok('nome demasiado longo recusado (400)', r.status === 400, `${r.status} ${alerta(r.html) || r.html.slice(0, 40)}`);

// reportar válido
r = await pedir('/reportar', { method: 'POST', multipart: { ...rep, municipio: '190', bairro: '49', foto: foto(png) } });
ok('reporte válido', r.status === 302 && /^\/pessoas\/\d+$/.test(r.local || ''), r.local);
const pagina = r.local;
r = await pedir(pagina);
ok('página da pessoa mostra o local', /Zango, Viana, Luanda/.test(r.html));
ok('página da pessoa mostra o contacto de quem reportou', /Teste E2E/.test(r.html) && /\+244 999 000 111/.test(r.html));
ok('a pessoa aparece na pesquisa', (await pedir('/?q=Pessoa+E2E')).html.includes(pagina));
ok('a pessoa aparece no filtro por município', (await pedir('/?provincia=13&municipio=190')).html.includes(pagina));
const fotoUrl = (r.html.match(/src="(\/fotos\/[^"]+)"/) || [])[1];
ok('a foto é servida', fotoUrl && (await pedir(fotoUrl)).status === 200, fotoUrl);

}
