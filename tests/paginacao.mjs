// Paginação do painel da polícia (casos e registos) e da API; a página inicial usa carrossel.
export const titulo = 'Paginação';
export const precisaDePaginas = true;

export default async function ({ B, dados: d, ok }) {
let cookie = '';
const pedir = async (c, o = {}) => { const r = await fetch(B + c, { redirect: 'manual', ...o, headers: { 'user-agent': 'pag', ...(cookie && { cookie }), ...(o.headers || {}) } });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]; return { status: r.status, h: r.headers, html: await r.text(), local: r.headers.get('location') }; };
const cartoes = (h) => (h.match(/class="cartao"/g) || []).length;
const casosNa = (h) => (h.match(/<article class="caso"/g) || []).length;
const linhas = (h) => (h.match(/<tr class="registo/g) || []).length;
const atual = (h) => (h.match(/aria-current="page">(\d+)</) || [])[1];
const ligacoes = (h) => [...h.matchAll(/class="paginacao-numero" href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));

// público: API paginada; a página inicial mostra carrossel, sem paginação
let r = await pedir('/api/pessoas?porPagina=1');
const total = Number(r.h.get('x-total-count'));
ok('API: total nos cabeçalhos', total >= 1, `X-Total-Count=${total}`);
r = await pedir('/api/pessoas?porPagina=1&pagina=2'); ok('API: porPagina e pagina', JSON.parse(r.html).length === Math.min(1, total - 1) && r.h.get('x-pagina') === (total > 1 ? '2' : '1'));
r = await pedir('/api/pessoas?porPagina=999'); ok('API: porPagina limitado a 50', JSON.parse(r.html).length <= 50);
r = await pedir('/'); ok('página inicial sem paginação', !/class="paginacao"/.test(r.html));
ok('…com o carrossel de pessoas (quando há mais de 4)', total <= 4 || /carrossel--pessoas/.test(r.html));

// polícia
r = await pedir('/admin/entrar'); const t = r.html.match(/name="_csrf" value="([^"]+)"/)[1];
r = await pedir('/admin/entrar', { method: 'POST', body: new URLSearchParams({ _csrf: t, email: d.email, senha: d.senha }) });
ok('agente entra', r.status === 302);
r = await pedir('/admin?estado=arquivado');
ok('painel: 5 casos por página', casosNa(r.html) === 5 && atual(r.html) === '1', `${casosNa(r.html)}`);
ok('…resumo com o total e a página', /28 casos · página 1 de 6/.test(r.html), (r.html.match(/casos-resumo">([^<]*)/) || [])[1]);
r = await pedir('/admin?estado=arquivado&pagina=2'); const n2 = casosNa(r.html);
ok('painel: página 2', n2 === 5 && atual(r.html) === '2', `${n2}`);
r = await pedir('/admin?estado=arquivado&q=E2E+Admin');
ok('pesquisa: 25 resultados em 5 páginas', /25 casos encontrados com estes filtros · página 1 de 5/.test(r.html));
ok('…as ligações mantêm o estado e a pesquisa', ligacoes(r.html).some((l) => l.includes('estado=arquivado') && l.includes('q=E2E+Admin') && l.includes('pagina=2')), ligacoes(r.html).join(' '));
// mudar um caso na página 2 volta à página 2 com os filtros
r = await pedir('/admin?estado=arquivado&q=E2E+Admin&pagina=2');
const caso = r.html.match(/action="\/admin\/casos\/(\d+)"/)[1];
const voltar = r.html.match(/name="voltar" value="([^"]+)"/)[1].replace(/&amp;/g, '&');
const t2 = r.html.match(/name="_csrf" value="([^"]+)"/)[1];
r = await pedir(`/admin/casos/${caso}`, { method: 'POST', body: new URLSearchParams({ _csrf: t2, estado: 'arquivado', observacao: 'E2E', voltar }) });
ok('depois de guardar um caso volta à mesma página e filtros', r.local === '/admin?estado=arquivado&q=E2E+Admin&pagina=2', r.local);
r = await pedir('/admin/registos');
ok('registos: 5 por página', linhas(r.html) === 5 && atual(r.html) === '1', `${linhas(r.html)}`);
r = await pedir('/admin/registos?pagina=2'); ok('registos: página 2', linhas(r.html) === 5 && atual(r.html) === '2', `${linhas(r.html)}`);
ok('…ligações levam à tabela de registos', ligacoes(r.html).every((l) => l.endsWith('#registos')));
r = await pedir('/admin/registos?tipo=login&pagina=2'); ok('registos filtrados: ligações mantêm o filtro', ligacoes(r.html).every((l) => l.includes('tipo=login')), ligacoes(r.html).join(' '));

}
