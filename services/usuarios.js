const Usuarios = require('../models/usuarios');
const Provincias = require('../models/provincias');
const { gerarHash, conferir, conferirConta } = require('./senhas');
const { terminarSessoesDe } = require('../configs/sessoes');
const { normalizar } = require('./telefone');
const { ErroDeValidacao, exigir, limitar, exigirDataPassada } = require('./erros');

// email opcional: em minúsculas, ou null
function validarEmail(valor) {
  const email = String(valor || '').trim().toLowerCase() || null;
  if (email && (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) throw new ErroDeValidacao('Email inválido.');
  return email;
}

async function registar(dados) {
  exigir(dados, ['nome_completo', 'telefone', 'senha', 'aniversario', 'provincia']);
  limitar(dados, { nome_completo: [150, 'Nome completo'], email: [255, 'Email'] });
  if (String(dados.senha).length < 8) {
    throw new ErroDeValidacao('A palavra-passe deve ter pelo menos 8 caracteres.');
  }
  const telefone = normalizar(dados.telefone);
  if (!telefone) throw new ErroDeValidacao('Telefone inválido. Use um número angolano de 9 dígitos, por exemplo 923 456 789.');
  const email = validarEmail(dados.email);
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

async function alterarEmail(id, valor) {
  const email = validarEmail(valor);
  try {
    await Usuarios.atualizar(id, { email });
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') throw new ErroDeValidacao('Este email já está associado a outra conta.');
    throw erro;
  }
  return email;
}

// exige a palavra-passe atual; termina as outras sessões da conta
async function alterarSenha(id, { atual, nova, confirmacao }, sessaoAtual) {
  if (!(await conferir(String(atual || ''), await Usuarios.senhaDe(id)))) {
    throw new ErroDeValidacao('A palavra-passe atual está incorreta.');
  }
  if (String(nova || '').length < 8) throw new ErroDeValidacao('A nova palavra-passe deve ter pelo menos 8 caracteres.');
  if (nova !== confirmacao) throw new ErroDeValidacao('A confirmação não coincide com a nova palavra-passe.');
  await Usuarios.atualizar(id, { senha: await gerarHash(String(nova)) });
  await terminarSessoesDe('usuario', id, sessaoAtual);
}

module.exports = { registar, autenticar, alterarEmail, alterarSenha };
