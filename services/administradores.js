const Administradores = require('../models/administradores');
const { gerarHash, conferir } = require('./senhas');
const { ErroDeValidacao, exigir } = require('./erros');

async function registar(dados) {
  exigir(dados, ['nome', 'sobrenome', 'bi', 'nip', 'aniversario', 'telefone', 'email', 'senha', 'provincia']);
  if (String(dados.senha).length < 12) {
    throw new ErroDeValidacao('A palavra-passe de administrador deve ter pelo menos 12 caracteres.');
  }
  return Administradores.criar({ ...dados, senha: await gerarHash(String(dados.senha)) });
}

async function autenticar(email, senha) {
  const conta = await Administradores.procurarParaLogin(String(email || ''));
  if (!conta || !(await conferir(String(senha || ''), conta.senha))) return null;
  return Administradores.procurarPorId(conta.id);
}

module.exports = { registar, autenticar };
