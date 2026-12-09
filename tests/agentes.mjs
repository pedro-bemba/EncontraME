// Gestão de agentes pelo gestor: criar, palavra-passe temporária, redefinir, desativar e reativar.
import { cliente, alerta } from './apoio/http.mjs';

export const titulo = 'Gestão de agentes';

export default async function ({ B, dados, ok }) {
  const gestor = cliente(B);
  await gestor.pedir('/admin/entrar');
  let r = await gestor.pedir('/admin/entrar', { method: 'POST', form: { email: dados.email, senha: dados.senha } });
  ok('gestor entra', r.status === 302 && r.local === '/admin');
  r = await gestor.pedir('/admin'); ok('o menu do gestor mostra "Agentes"', r.html.includes('href="/admin/agentes"'));
  r = await gestor.pedir('/admin/agentes'); ok('lista de agentes', r.status === 200 && r.html.includes(dados.email) && /papel--gestor/.test(r.html));

  // criar
  r = await gestor.pedir('/admin/agentes/novo'); ok('formulário de novo agente', r.status === 200);
  const novo = {
    nome: 'Novo', sobrenome: 'Agente E2E', nip: 'e2e-novo-1', bi: '888888888LA888', email: 'E2E-Novo@Teste.local',
    telefone: '999 000 555', aniversario: '1990-02-02', provincia: String(dados.luanda), papel: 'agente',
  };
  r = await gestor.pedir('/admin/agentes', { method: 'POST', form: { ...novo, email: 'invalido' } });
  ok('email inválido recusado, com os dados mantidos', r.status === 400 && /Email inválido/.test(r.html) && r.html.includes('value="Agente E2E"'));
  r = await gestor.pedir('/admin/agentes', { method: 'POST', form: novo });
  const temporaria = (r.html.match(/senha-temporaria-valor"><code>([^<]+)</) || [])[1];
  ok('agente criado, com palavra-passe temporária mostrada uma vez', r.status === 200 && /^[A-Za-z0-9]{4}(-[A-Za-z0-9]{4}){3}$/.test(temporaria || ''), temporaria);
  ok('…sem caracteres que se confundem (0, O, 1, l, I)', !/[0O1lI]/.test(temporaria || ''));
  ok('…e a barra lateral continua a ser a do gestor', /Olá, agente Agente/.test(r.html) && !/Olá, agente Novo/.test(r.html));
  r = await gestor.pedir('/admin/agentes', { method: 'POST', form: novo });
  ok('o mesmo agente não pode ser criado duas vezes', r.status === 400 && /Já existe um agente/.test(r.html));
  r = await gestor.pedir('/admin/agentes?q=e2e-novo');
  const idNovo = (r.html.match(/e2e-novo@teste\.local[\s\S]*?\/admin\/agentes\/(\d+)\/estado/) || [])[1];
  ok('a pesquisa encontra o novo agente, a aguardar nova palavra-passe', Boolean(idNovo) && /A aguardar nova palavra-passe/.test(r.html) && /1 conta encontrada para/.test(r.html));
  r = await gestor.pedir('/admin/agentes?q=ninguem-com-este-nome'); ok('pesquisa sem resultados', /Nenhum agente encontrado/.test(r.html));

  // primeira entrada: tem de trocar a palavra-passe
  const ag = cliente(B);
  await ag.pedir('/admin/entrar');
  r = await ag.pedir('/admin/entrar', { method: 'POST', form: { email: 'e2e-novo@teste.local', senha: temporaria } });
  ok('o agente entra com a palavra-passe temporária', r.status === 302);
  r = await ag.pedir('/admin'); ok('…mas é levado ao perfil', r.status === 302 && r.local === '/admin/perfil');
  r = await ag.pedir('/admin/registos'); ok('…e não abre outras páginas', r.status === 302 && r.local === '/admin/perfil');
  r = await ag.pedir('/admin/perfil'); ok('o perfil pede uma palavra-passe nova', /Escolha uma palavra-passe nova para continuar/.test(r.html));
  r = await ag.pedir('/admin/perfil/senha', { method: 'POST', form: { atual: temporaria, nova: temporaria, confirmacao: temporaria } });
  ok('a nova tem de ser diferente da temporária', r.status === 400 && /diferente da atual/.test(r.html));
  r = await ag.pedir('/admin/perfil/senha', { method: 'POST', form: { atual: temporaria, nova: 'senha-nova-agente-1', confirmacao: 'senha-nova-agente-1' } });
  ok('palavra-passe definida, entra no painel', r.status === 302 && r.local === '/admin', r.local);
  r = await ag.pedir('/admin'); ok('o painel abre', r.status === 200 && /Já tem acesso a toda a área da polícia/.test(r.html));
  r = await ag.pedir('/admin/agentes'); ok('um agente sem papel de gestor não gere agentes (403)', r.status === 403 && /Só os gestores/.test(r.html));
  ok('…nem vê "Agentes" no menu', !(await ag.pedir('/admin')).html.includes('href="/admin/agentes"'));

  // redefinir pelo gestor
  await gestor.pedir('/admin/agentes');
  r = await gestor.pedir(`/admin/agentes/${idNovo}/senha`, { method: 'POST', form: { voltar: '/admin/agentes' } });
  const temporaria2 = (r.html.match(/senha-temporaria-valor"><code>([^<]+)</) || [])[1];
  ok('o gestor redefine a palavra-passe', r.status === 200 && Boolean(temporaria2) && temporaria2 !== temporaria);
  r = await ag.pedir('/admin'); ok('…as sessões do agente terminam', r.status === 302 && r.local.startsWith('/admin/entrar'), r.local);
  const ag2 = cliente(B); await ag2.pedir('/admin/entrar');
  r = await ag2.pedir('/admin/entrar', { method: 'POST', form: { email: 'e2e-novo@teste.local', senha: 'senha-nova-agente-1' } });
  ok('…a palavra-passe anterior deixa de entrar', r.status === 401);
  r = await ag2.pedir('/admin/entrar', { method: 'POST', form: { email: 'e2e-novo@teste.local', senha: temporaria2 } });
  ok('…a temporária nova entra', r.status === 302);
  await ag2.pedir('/admin/perfil');
  await ag2.pedir('/admin/perfil/senha', { method: 'POST', form: { atual: temporaria2, nova: 'senha-nova-agente-2', confirmacao: 'senha-nova-agente-2' } });

  // desativar e reativar
  await gestor.pedir('/admin/agentes');
  r = await gestor.pedir(`/admin/agentes/${idNovo}/estado`, { method: 'POST', form: { acao: 'desativar', voltar: '/admin/agentes' } });
  ok('o gestor desativa o agente', r.status === 302 && r.local === '/admin/agentes');
  r = await gestor.pedir('/admin/agentes?q=e2e-novo'); ok('…com aviso e estado "Desativado"', /foi desativado/.test(r.html) && /estado-conta--inativo/.test(r.html));
  r = await ag2.pedir('/admin'); ok('…a sessão aberta do agente termina', r.status === 302 && r.local.startsWith('/admin/entrar'));
  const ag3 = cliente(B); await ag3.pedir('/admin/entrar');
  r = await ag3.pedir('/admin/entrar', { method: 'POST', form: { email: 'e2e-novo@teste.local', senha: 'senha-nova-agente-2' } });
  ok('…e não consegue entrar (conta desativada)', r.status === 403 && /conta foi desativada/.test(r.html), `${r.status} ${alerta(r.html) || ''}`);
  await gestor.pedir('/admin/agentes');
  r = await gestor.pedir(`/admin/agentes/${idNovo}/estado`, { method: 'POST', form: { acao: 'ativar', voltar: '/admin/agentes' } });
  r = await ag3.pedir('/admin/entrar', { method: 'POST', form: { email: 'e2e-novo@teste.local', senha: 'senha-nova-agente-2' } });
  ok('reativado, volta a entrar', r.status === 302 && r.local === '/admin');

  // limites
  await gestor.pedir('/admin/agentes');
  r = await gestor.pedir(`/admin/agentes/${dados.admin}/estado`, { method: 'POST', form: { acao: 'desativar', voltar: '/admin/agentes' } });
  r = await gestor.pedir('/admin/agentes'); ok('o gestor não se pode desativar a si próprio', /Não pode desativar a sua própria conta/.test(r.html));
  r = await gestor.pedir('/admin/agentes/abc/estado', { method: 'POST', form: { acao: 'desativar' } }); ok('identificador inválido dá 404', r.status === 404);
  r = await gestor.pedir('/admin/agentes/999999/senha', { method: 'POST' }); ok('agente inexistente dá 404', r.status === 404);
  r = await gestor.pedir('/admin/registos?tipo=agente_criado');
  ok('as ações ficam nos registos de segurança', r.html.includes('e2e-novo@teste.local'));
}
