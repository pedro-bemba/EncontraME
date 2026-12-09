// Avisos por email: caso novo (cidadão e agentes), mudança de estado e pessoa encontrada.
import { createRequire } from 'node:module';
import { cliente } from './apoio/http.mjs';

const sharp = createRequire(import.meta.url)('sharp');
export const titulo = 'Notificações';

export default async function ({ B, dados, ok, consola }) {
  const PNG = await sharp({ create: { width: 64, height: 64, channels: 3, background: '#557799' } }).png().toBuffer();
  // os emails saem em segundo plano: espera até aparecerem na consola
  const esperar = async (condicao) => {
    for (let i = 0; i < 40; i++) {
      if (condicao(consola())) return true;
      await new Promise((r) => setTimeout(r, 100));
    }
    return false;
  };
  // texto de um email (do "Para:" até ao fim do aviso automático) cujo assunto contém "assunto"
  const email = (para, assunto) => {
    const blocos = consola().split('[correio] Para: ').slice(1);
    return blocos.filter((b) => b.startsWith(para) && b.includes(assunto)).at(-1) || '';
  };
  const contar = (para, assunto) => consola().split('[correio] Para: ').slice(1).filter((b) => b.startsWith(para) && b.includes(assunto)).length;

  // cidadão com email reporta um caso
  const c = cliente(B);
  await c.pedir('/auth');
  await c.pedir('/auth/registar', { method: 'POST', form: {
    nome_completo: 'Notificada E2E', telefone: '999 000 444', email: 'e2e-notif@teste.local',
    senha: 'senha-notif-1', aniversario: '1990-01-01', provincia: String(dados.luanda),
  } });
  await c.pedir('/reportar');
  let r = await c.pedir('/reportar', { method: 'POST', multipart: {
    nome: 'Pessoa', sobrenome: 'E2E Notif', aniversario: '2001-01-01', provincia: String(dados.luanda),
    relacao: 'familia', consentimento: 'sim', foto: new File([PNG], 'f.png', { type: 'image/png' }),
  } });
  const pessoa = (r.local || '').split('/').pop();
  ok('caso reportado', r.status === 302);
  ok('o cidadão recebe a confirmação', await esperar(() => email('e2e-notif@teste.local', 'Registámos o desaparecimento de Pessoa E2E Notif')));
  ok('…com a ligação para "Os meus casos"', email('e2e-notif@teste.local', 'Registámos').includes('/conta'));
  ok('os agentes da província recebem o aviso', await esperar(() => email(dados.email, 'Novo caso: Pessoa E2E Notif (Luanda)')));
  const aviso = email(dados.email, 'Novo caso: Pessoa E2E Notif');
  ok('…com a ligação para o caso na área da polícia', /\/admin\?estado=em\+andamento&q=Pessoa\+E2E\+Notif/.test(aviso));
  ok('…sem o telefone nem o email de quem reportou', !aviso.includes('999 000 444') && !aviso.includes('e2e-notif@'));

  // a polícia muda o estado
  const p = cliente(B);
  await p.pedir('/admin/entrar');
  await p.pedir('/admin/entrar', { method: 'POST', form: { email: dados.email, senha: dados.senha } });
  r = await p.pedir('/admin?estado=em+andamento&q=E2E+Notif');
  const caso = (r.html.match(/action="\/admin\/casos\/(\d+)"/) || [])[1];
  r = await p.pedir(`/admin/casos/${caso}`, { method: 'POST', form: { estado: 'arquivado', observacao: 'Observação interna secreta E2E' } });
  ok('o agente arquiva o caso', r.status === 302);
  ok('o cidadão recebe a atualização "Arquivado"', await esperar(() => email('e2e-notif@teste.local', 'Atualização do caso de Pessoa E2E Notif: Arquivado')));
  ok('…sem as observações internas da polícia', !email('e2e-notif@teste.local', ': Arquivado').includes('secreta'));
  r = await p.pedir('/admin?estado=arquivado&q=E2E+Notif');
  await p.pedir(`/admin/casos/${caso}`, { method: 'POST', form: { estado: 'arquivado', observacao: 'Só mudou a observação' } });
  await new Promise((res) => setTimeout(res, 600));
  ok('mudar só a observação não envia email', contar('e2e-notif@teste.local', 'Atualização do caso') === 1);
  r = await p.pedir('/admin?estado=arquivado&q=E2E+Notif');
  await p.pedir(`/admin/casos/${caso}`, { method: 'POST', form: { estado: 'em andamento', observacao: 'Reaberto' } });
  ok('reaberto: o cidadão recebe "Em investigação"', await esperar(() => email('e2e-notif@teste.local', ': Em investigação')));

  // a família indica que a pessoa foi encontrada: avisa o agente do caso
  await c.pedir('/conta');
  await c.pedir(`/conta/casos/${pessoa}/encontrada`, { method: 'POST' });
  ok('o agente do caso é avisado de que a pessoa foi encontrada', await esperar(() => email(dados.email, `Pessoa encontrada: Pessoa E2E Notif (caso #${caso})`)));

  // um cidadão sem email: os agentes são avisados, ele não
  const s = cliente(B);
  await s.pedir('/auth');
  await s.pedir('/auth/registar', { method: 'POST', form: {
    nome_completo: 'Sem Email E2E', telefone: '999 000 111', senha: 'senha-sem-1', aniversario: '1990-01-01', provincia: String(dados.luanda),
  } });
  await s.pedir('/reportar');
  await s.pedir('/reportar', { method: 'POST', multipart: {
    nome: 'Outra', sobrenome: 'E2E Notif', aniversario: '2002-02-02', provincia: String(dados.luanda),
    relacao: 'familia', consentimento: 'sim', foto: new File([PNG], 'f.png', { type: 'image/png' }),
  } });
  ok('sem email do cidadão, os agentes são avisados na mesma', await esperar(() => email(dados.email, 'Novo caso: Outra E2E Notif')));
  ok('…e não há email para o cidadão', !consola().includes('Registámos o desaparecimento de Outra E2E Notif'));
}
