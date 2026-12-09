const { randomInt } = require('crypto');
const Administradores = require('../models/administradores');
const Provincias = require('../models/provincias');
const { gerarHash, conferir, conferirConta } = require('./senhas');
const { normalizar } = require('./telefone');
const { terminarSessoesDe } = require('../configs/sessoes');
const { ErroDeValidacao, exigir, limitar, exigirDataPassada } = require('./erros');

const PAPEIS = ['agente', 'gestor'];

// palavra-passe temporária: 16 caracteres sem os que se confundem (0/O, 1/l/I), fácil de ditar
const ALFABETO = 'abcdefghjkmnpqrstuvwxyzACDEFGHJKLMNPQRSTUVWXYZ23456789';
function gerarTemporaria() {
  const grupos = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => ALFABETO[randomInt(ALFABETO.length)]).join(''));
  return grupos.join('-');
}

async function validarDados(dados) {
  exigir(dados, ['nome', 'sobrenome', 'bi', 'nip', 'aniversario', 'telefone', 'email', 'provincia']);
  limitar(dados, {
    nome: [100, 'Nome'], sobrenome: [100, 'Sobrenome'], bi: [14, 'BI'], nip: [50, 'NIP'], email: [255, 'Email'],
  });
  const telefone = normalizar(dados.telefone);
  if (!telefone) throw new ErroDeValidacao('Telefone inválido.');
  const email = String(dados.email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ErroDeValidacao('Email inválido.');
  exigirDataPassada(dados.aniversario);
  if (!(await Provincias.procurarPorId(dados.provincia))) throw new ErroDeValidacao('Província inválida.');
  const papel = PAPEIS.includes(dados.papel) ? dados.papel : 'agente';
  return {
    nome: String(dados.nome).trim(), sobrenome: String(dados.sobrenome).trim(),
    bi: String(dados.bi).trim().toUpperCase(), nip: String(dados.nip).trim().toUpperCase(),
    aniversario: dados.aniversario, telefone, email, provincia: dados.provincia, papel,
  };
}

async function gravar(dados) {
  try {
    return await Administradores.criar(dados);
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') throw new ErroDeValidacao('Já existe um agente com este BI, NIP, telefone ou email.');
    throw erro;
  }
}

// usado pelo seed do primeiro gestor: a palavra-passe vem do .env
async function registar(dados) {
  if (String(dados.senha || '').length < 12) {
    throw new ErroDeValidacao('A palavra-passe de administrador deve ter pelo menos 12 caracteres.');
  }
  const validos = await validarDados(dados);
  return gravar({ ...validos, senha: await gerarHash(String(dados.senha)) });
}

// criado por um gestor: recebe uma palavra-passe temporária, que tem de trocar ao entrar
async function criarAgente(dados) {
  const validos = await validarDados(dados);
  const senha = gerarTemporaria();
  const id = await gravar({ ...validos, senha: await gerarHash(senha), trocar_senha: true });
  return { id, senha, agente: validos };
}

// devolve a conta, null se as credenciais estiverem erradas, ou { desativada: true }
async function autenticar(email, senha) {
  const conta = await Administradores.procurarParaLogin(String(email || ''));
  if (!(await conferirConta(String(senha || ''), conta?.senha))) return null;
  if (!conta.ativo) return { desativada: true };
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
  if (await senhaCorreta(id, nova)) throw new ErroDeValidacao('A nova palavra-passe tem de ser diferente da atual.');
  await Administradores.atualizar(id, { senha: await gerarHash(String(nova)), trocar_senha: false });
}

// pelo gestor: nova palavra-passe temporária e fim das sessões do agente
async function redefinirSenha(id) {
  const senha = gerarTemporaria();
  if (!(await Administradores.atualizar(id, { senha: await gerarHash(senha), trocar_senha: true }))) return null;
  await terminarSessoesDe('admin', id);
  return senha;
}

// desativar termina as sessões; fica sempre pelo menos um gestor ativo
async function definirAtivo(id, ativo) {
  const agente = await Administradores.estado(id);
  if (!agente) return null;
  if (!ativo && agente.papel === 'gestor' && (await Administradores.gestoresAtivos()) <= 1) {
    throw new ErroDeValidacao('Não pode desativar o único gestor ativo.');
  }
  await Administradores.atualizar(id, { ativo: Boolean(ativo) });
  if (!ativo) await terminarSessoesDe('admin', id);
  return agente;
}

module.exports = {
  PAPEIS, registar, criarAgente, autenticar, senhaCorreta, alterarSenha, redefinirSenha, definirAtivo,
};
