const Usuarios = require('../models/usuarios');
const { gerarHash, conferir } = require('./senhas');
const { ErroDeValidacao, exigir } = require('./erros');

async function registar(dados) {
  exigir(dados, ['nome_completo', 'telefone', 'senha', 'aniversario', 'provincia']);
  if (String(dados.senha).length < 8) {
    throw new ErroDeValidacao('A palavra-passe deve ter pelo menos 8 caracteres.');
  }
  try {
    return await Usuarios.criar({
      ...dados,
      email: dados.email || null,
      senha: await gerarHash(String(dados.senha)),
    });
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') throw new ErroDeValidacao('Telefone ou email já registado.');
    throw erro;
  }
}

async function autenticar(telefone, senha) {
  const conta = await Usuarios.procurarParaLogin(String(telefone || ''));
  if (!conta || !(await conferir(String(senha || ''), conta.senha))) return null;
  return Usuarios.procurarPorId(conta.id);
}

module.exports = { registar, autenticar };
