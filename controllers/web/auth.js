const usuarios = require('../../services/usuarios');
const localizacoes = require('../../services/localizacoes');
const iniciarSessao = require('../../middlewares/iniciarSessao');
const seguranca = require('../../services/seguranca');
const { normalizar } = require('../../services/telefone');

// "dados" repõe o que foi escrito (nunca a palavra-passe) quando há um erro
const AVISOS = { senha: 'Palavra-passe alterada. Já pode entrar com a nova.' };

async function mostrar(res, { erro = null, status = 200, dados = {}, entrar = {}, aviso = null } = {}) {
  res.status(status).render('public/auth', {
    titulo: 'Entrar', erro, aviso, dados, entrar, provincias: await localizacoes.provincias(),
  });
}

const interno = (caminho) => (typeof caminho === 'string' && /^\/(?![\/\\])/.test(caminho) ? caminho : '/');

async function concluir(req, res, id) {
  const destino = interno(req.session.voltarPara);
  await iniciarSessao(req, { id, tipo: 'usuario' });
  res.redirect(destino);
}

// quem já entrou não precisa de voltar a entrar nem de criar conta
exports.formulario = (req, res) => {
  if (req.session.conta?.tipo === 'usuario') return res.redirect(interno(req.session.voltarPara));
  return mostrar(res, { aviso: AVISOS[req.query.aviso] || null });
};

exports.registar = async (req, res) => {
  try {
    await concluir(req, res, await usuarios.registar(req.body));
  } catch (erro) {
    if (erro.status !== 400) throw erro;
    const { senha, ...dados } = req.body;
    await mostrar(res, { erro: erro.message, status: 400, dados });
  }
};

exports.entrar = async (req, res) => {
  const escrito = String(req.body.telefone || '').trim().slice(0, 30);
  const telefone = normalizar(escrito) || escrito;

  const bloqueio = await seguranca.bloqueioDeLogin(req, telefone);
  if (bloqueio) return mostrar(res, { erro: bloqueio, status: 429, entrar: { telefone: escrito } });

  const conta = await usuarios.autenticar(telefone, req.body.senha);
  if (!conta) {
    await seguranca.loginFalhou(req, 'cidadão', telefone);
    return mostrar(res, { erro: 'Telefone ou palavra-passe incorretos.', status: 401, entrar: { telefone: escrito } });
  }
  await concluir(req, res, conta.id);
};

exports.sair = async (req, res, next) => {
  const conta = req.session.conta;
  if (conta?.tipo === 'admin') await seguranca.registar(req, { tipo: 'sessao_terminada', admin: conta.id });
  const destino = conta?.tipo === 'admin' ? '/admin/entrar' : '/';
  req.session.destroy((erro) => (erro ? next(erro) : res.redirect(destino)));
};
