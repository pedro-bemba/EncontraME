// Recuperação da palavra-passe dos cidadãos por email: ligação de uso único, válida 30 minutos.
const { randomBytes, createHash } = require('crypto');
const Usuarios = require('../models/usuarios');
const Recuperacoes = require('../models/recuperacoes');
const correio = require('./correio');
const { gerarHash } = require('./senhas');
const { terminarSessoesDe } = require('../configs/sessoes');
const { ErroDeValidacao } = require('./erros');

const PRAZO_MINUTOS = 30;
// pedidos por conta numa hora (além do limite por IP nas rotas)
const MAXIMO_POR_HORA = 3;

// só o hash do código fica guardado
const hashDe = (codigo) => createHash('sha256').update(String(codigo)).digest('hex');

// a resposta é sempre a mesma, exista ou não a conta: não revela que emails estão registados
async function pedir(emailEscrito, enderecoDoSite) {
  const email = String(emailEscrito || '').trim().toLowerCase();
  if (!email || email.length > 255) throw new ErroDeValidacao('Indique o email da sua conta.');
  const conta = await Usuarios.procurarPorEmail(email);
  if (!conta) return null;
  if ((await Recuperacoes.contarRecentes(conta.id, 60)) >= MAXIMO_POR_HORA) return null;

  const codigo = randomBytes(32).toString('base64url');
  await Recuperacoes.criar({ usuario: conta.id, hash: hashDe(codigo), expira: Date.now() + PRAZO_MINUTOS * 60 * 1000 });
  await correio.enviar({
    para: conta.email,
    assunto: 'Recuperar a palavra-passe do Encontra-me',
    texto: [
      `Olá, ${conta.nome_completo}.`,
      '',
      'Recebemos um pedido para escolher uma nova palavra-passe para a sua conta no Encontra-me.',
      `Abra esta ligação nos próximos ${PRAZO_MINUTOS} minutos:`,
      '',
      `${enderecoDoSite}/auth/redefinir/${codigo}`,
      '',
      'Se não fez este pedido, ignore este email: a sua palavra-passe continua a mesma.',
    ].join('\n'),
  });
  return conta.id;
}

const valido = (codigo) => (codigo ? Recuperacoes.procurarValido(hashDe(codigo)) : null);

async function redefinir(codigo, nova, confirmacao) {
  const pedido = await valido(codigo);
  if (!pedido) throw new ErroDeValidacao('Esta ligação expirou ou já foi usada. Peça uma nova.');
  if (String(nova || '').length < 8) throw new ErroDeValidacao('A palavra-passe deve ter pelo menos 8 caracteres.');
  if (nova !== confirmacao) throw new ErroDeValidacao('A confirmação não coincide com a nova palavra-passe.');

  await Usuarios.atualizar(pedido.usuario, { senha: await gerarHash(String(nova)) });
  await Recuperacoes.marcarUsados(pedido.usuario);
  // quem tinha a palavra-passe antiga (e uma sessão aberta) deixa de ter acesso
  await terminarSessoesDe('usuario', pedido.usuario);
  return pedido.usuario;
}

module.exports = { pedir, valido, redefinir, PRAZO_MINUTOS };
