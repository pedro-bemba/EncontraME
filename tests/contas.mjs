import { createRequire } from 'node:module';
const sharp = createRequire(import.meta.url)('sharp');
// Cidadão: "Os meus casos", fechar um caso, email, palavra-passe e recuperação por email.
import { cliente, alerta } from './apoio/http.mjs';

export const titulo = 'Contas dos cidadãos';
// uma foto pequena, válida
const PNG = await sharp({ create: { width: 64, height: 64, channels: 3, background: '#557799' } }).png().toBuffer();

export default async function ({ B, dados, ok, consola }) {
  const c = cliente(B);
  let r = await c.pedir('/auth');
  r = await c.pedir('/auth/registar', { method: 'POST', form: {
    nome_completo: 'Cidadã E2E', telefone: '999 000 444', email: 'E2E-Cidada@Teste.local',
    senha: 'senha-cidada-1', aniversario: '1992-03-03', provincia: String(dados.luanda),
  } });
  ok('criar conta com email', r.status === 302, `${r.status} ${alerta(r.html) || ''}`);
  r = await c.pedir('/'); ok('o menu mostra "Os meus casos"', r.html.includes('href="/conta"'));
  r = await c.pedir('/conta'); ok('Os meus casos, ainda vazio', r.status === 200 && /Ainda não registou nenhum caso/.test(r.html));
  ok('…e o menu continua a mostrar "Os meus casos" e "Sair"', /class="nav-meus-casos" href="\/conta"/.test(r.html) && />Sair</.test(r.html));
  ok('email guardado em minúsculas', r.html.includes('value="e2e-cidada@teste.local"'));
  r = await c.pedir('/conta/semnada'); ok('endereço inexistente em /conta dá 404', r.status === 404);

  // reportar e acompanhar
  r = await c.pedir('/reportar');
  r = await c.pedir('/reportar', { method: 'POST', multipart: {
    nome: 'Desaparecida', sobrenome: 'E2E Contas', aniversario: '2000-01-01', provincia: String(dados.luanda),
    relacao: 'familia', consentimento: 'sim', descricao: 'Teste', foto: new File([PNG], 'f.png', { type: 'image/png' }),
  } });
  const pagina = r.local || '';
  ok('reportar um caso', /^\/pessoas\/\d+$/.test(pagina), pagina);
  const id = pagina.split('/').pop();
  r = await c.pedir('/conta');
  ok('o caso aparece em "Os meus casos" como Registado', r.html.includes('E2E Contas') && /situacao--em-andamento">Registado/.test(r.html));

  // só quem reportou pode fechar o caso
  const outro = cliente(B);
  await outro.pedir('/auth');
  await outro.pedir('/auth/registar', { method: 'POST', form: {
    nome_completo: 'Outro E2E', telefone: '999 000 111', senha: 'senha-outro-1', aniversario: '1990-01-01', provincia: String(dados.luanda),
  } });
  await outro.pedir('/conta');
  r = await outro.pedir(`/conta/casos/${id}/encontrada`, { method: 'POST' });
  ok('outro cidadão não consegue fechar o caso (404)', r.status === 404, `${r.status}`);

  await c.pedir('/conta');
  r = await c.pedir(`/conta/casos/${id}/encontrada`, { method: 'POST' });
  ok('"A pessoa foi encontrada" fecha o caso', r.status === 302 && r.local === '/conta', `${r.status} ${r.local}`);
  r = await c.pedir('/conta');
  ok('…com aviso e o estado "Pessoa encontrada"', /Obrigado por nos avisar/.test(r.html) && /situacao--resolvido">Pessoa encontrada/.test(r.html));
  r = await c.pedir(pagina); ok('…e a página pública deixa de existir (404)', r.status === 404);
  await c.pedir('/conta');
  r = await c.pedir(`/conta/casos/${id}/encontrada`, { method: 'POST' }); ok('um caso fechado não volta a ser fechado (404)', r.status === 404);

  // email
  await c.pedir('/conta');
  r = await c.pedir('/conta/email', { method: 'POST', form: { email: 'nao-e-email' } });
  ok('email inválido recusado', r.status === 400 && /Email inválido/.test(r.html));
  r = await c.pedir('/conta/email', { method: 'POST', form: { email: 'e2e-cidada@teste.local' } });
  ok('email guardado', r.status === 302);

  // palavra-passe: termina as outras sessões
  const s2 = cliente(B);
  await s2.pedir('/auth');
  r = await s2.pedir('/auth/entrar', { method: 'POST', form: { telefone: '999000444', senha: 'senha-cidada-1' } });
  ok('segunda sessão aberta noutro browser', r.status === 302);
  await c.pedir('/conta');
  r = await c.pedir('/conta/senha', { method: 'POST', form: { atual: 'errada-123', nova: 'nova-cidada-2', confirmacao: 'nova-cidada-2' } });
  ok('palavra-passe atual errada recusada', r.status === 400 && /atual está incorreta/.test(r.html));
  r = await c.pedir('/conta/senha', { method: 'POST', form: { atual: 'senha-cidada-1', nova: 'nova-cidada-2', confirmacao: 'nova-cidada-2' } });
  ok('palavra-passe alterada', r.status === 302);
  r = await c.pedir('/conta'); ok('…esta sessão continua', r.status === 200);
  r = await s2.pedir('/conta'); ok('…a outra sessão terminou', r.status === 302 && r.local === '/auth', `${r.status} ${r.local}`);

  // recuperação por email
  const a = cliente(B);
  r = await a.pedir('/auth'); ok('ligação "Esqueci-me da palavra-passe"', r.html.includes('href="/auth/recuperar"'));
  r = await a.pedir('/auth/recuperar'); ok('página de recuperação', r.status === 200);
  r = await a.pedir('/auth/recuperar', { method: 'POST', form: { email: 'ninguem-e2e@teste.local' } });
  const semConta = r.html.replace(/ninguem-e2e@teste\.local/g, '');
  r = await a.pedir('/auth/recuperar', { method: 'POST', form: { email: 'E2E-Cidada@teste.local' } });
  ok('mesma resposta com ou sem conta (não revela emails)', r.status === 200 && r.html.replace(/E2E-Cidada@teste\.local/g, '') === semConta && /Verifique o seu email/.test(r.html));
  const emails = consola();
  const ligacoes = [...emails.matchAll(/\/auth\/redefinir\/([A-Za-z0-9_-]{20,})/g)].map((m) => m[0]);
  ok('o email com a ligação só foi para a conta que existe', ligacoes.length === 1 && emails.includes('Para: e2e-cidada@teste.local') && !emails.includes('ninguem-e2e'));
  const ligacao = ligacoes[0];
  r = await a.pedir(ligacao); ok('a ligação leva ao formulário sem o código no endereço', r.status === 302 && r.local === '/auth/redefinir', r.local);
  r = await a.pedir('/auth/redefinir'); ok('formulário da nova palavra-passe', r.status === 200 && /Nova palavra-passe/.test(r.html));
  r = await a.pedir('/auth/redefinir', { method: 'POST', form: { nova: 'curta', confirmacao: 'curta' } });
  ok('palavra-passe curta recusada', r.status === 400);
  r = await a.pedir('/auth/redefinir', { method: 'POST', form: { nova: 'recuperada-3', confirmacao: 'recuperada-3' } });
  ok('nova palavra-passe guardada', r.status === 302 && r.local === '/auth?aviso=senha', r.local);
  r = await a.pedir('/auth?aviso=senha'); ok('…com aviso na página de entrada', /Palavra-passe alterada/.test(r.html));
  r = await c.pedir('/conta'); ok('…as sessões abertas terminaram', r.status === 302);
  const e = cliente(B); await e.pedir('/auth');
  r = await e.pedir('/auth/entrar', { method: 'POST', form: { telefone: '999000444', senha: 'nova-cidada-2' } });
  ok('a palavra-passe antiga já não entra', r.status === 401);
  r = await e.pedir('/auth/entrar', { method: 'POST', form: { telefone: '999000444', senha: 'recuperada-3' } });
  ok('a recuperada entra', r.status === 302);
  const f = cliente(B);
  await f.pedir(ligacao);
  r = await f.pedir('/auth/redefinir'); ok('a ligação não pode ser usada duas vezes', r.status === 400 && /Ligação inválida/.test(r.html));
  r = await cliente(B).pedir('/auth/redefinir/codigo-inventado-123456789012345');
  r = await f.pedir('/auth/redefinir'); ok('código inventado é recusado', r.status === 400);
}
