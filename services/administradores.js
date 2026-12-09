const Administradores = require('../models/administradores');
const { gerarHash, conferir, conferirConta } = require('./senhas');
const { normalizar } = require('./telefone');
const { ErroDeValidacao, exigir } = require('./erros');

async function registar(dados) {
  exigir(dados, ['nome', 'sobrenome', 'bi', 'nip', 'aniversario', 'telefone', 'email', 'senha', 'provincia']);
  if (String(dados.senha).length < 12) {
    throw new ErroDeValidacao('A palavra-passe de administrador deve ter pelo menos 12 caracteres.');
  }
  const telefone = normalizar(dados.telefone);
  if (!telefone) throw new ErroDeValidacao('Telefone inválido.');
  return Administradores.criar({ ...dados, telefone, senha: await gerarHash(String(dados.senha)) });
}

async function autenticar(email, senha) {
  const conta = await Administradores.procurarParaLogin(String(email || ''));
  if (!(await conferirConta(String(senha || ''), conta?.senha))) return null;
  return Administradores.procurarPorId(conta.id);
}

async function senhaCorreta(id, senha) {
  const guardada = await Administradores.senhaDe(id);
  return Boolean(guardada) && conferir(String(senha || ''), guardada);
}

async function alterarSenha(id, nova, confirmacao) {
  if (String(nova || '').length < 12) {
    throw new ErroDeValidacao('A nova palavra-passe deve ter pelo menos 12 caracteres.');
  }
  if (nova !== confirmacao) throw new ErroDeValidacao('A confirmação não coincide com a nova palavra-passe.');
  await Administradores.atualizar(id, { senha: await gerarHash(String(nova)) });
}

module.exports = { registar, autenticar, senhaCorreta, alterarSenha };
