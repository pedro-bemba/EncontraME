const Usuarios = require('../models/usuarios');
const Provincias = require('../models/provincias');
const { gerarHash, conferirConta } = require('./senhas');
const { normalizar } = require('./telefone');
const { ErroDeValidacao, exigir, limitar, exigirDataPassada } = require('./erros');

async function registar(dados) {
  exigir(dados, ['nome_completo', 'telefone', 'senha', 'aniversario', 'provincia']);
  limitar(dados, { nome_completo: [150, 'Nome completo'], email: [255, 'Email'] });
  if (String(dados.senha).length < 8) {
    throw new ErroDeValidacao('A palavra-passe deve ter pelo menos 8 caracteres.');
  }
  const telefone = normalizar(dados.telefone);
  if (!telefone) throw new ErroDeValidacao('Telefone inválido. Use um número angolano de 9 dígitos, por exemplo 923 456 789.');
  const email = String(dados.email || '').trim() || null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ErroDeValidacao('Email inválido.');
  exigirDataPassada(dados.aniversario);
  if (!(await Provincias.procurarPorId(dados.provincia))) throw new ErroDeValidacao('Província inválida.');

  try {
    return await Usuarios.criar({
      nome_completo: String(dados.nome_completo).trim(),
      telefone,
      email,
      senha: await gerarHash(String(dados.senha)),
      aniversario: dados.aniversario,
      provincia: dados.provincia,
    });
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') throw new ErroDeValidacao('Telefone ou email já registado.');
    throw erro;
  }
}

async function autenticar(telefone, senha) {
  const numero = normalizar(telefone);
  const conta = numero ? await Usuarios.procurarParaLogin(numero) : null;
  if (!(await conferirConta(String(senha || ''), conta?.senha))) return null;
  return Usuarios.procurarPorId(conta.id);
}

module.exports = { registar, autenticar };
