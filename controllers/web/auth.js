const usuarios = require('../../services/usuarios');
const localizacoes = require('../../services/localizacoes');
const iniciarSessao = require('../../middlewares/iniciarSessao');
const seguranca = require('../../services/seguranca');

async function mostrar(res, erro = null, status = 200) {
  res.status(status).render('public/auth', {
    titulo: 'Entrar', erro, provincias: await localizacoes.provincias(),
  });
}

async function concluir(req, res, id) {
  const destino = req.session.voltarPara || '/';
  await iniciarSessao(req, { id, tipo: 'usuario' });
  res.redirect(destino);
}

exports.formulario = (req, res) => mostrar(res);

exports.registar = async (req, res) => {
  try {
    await concluir(req, res, await usuarios.registar(req.body));
  } catch (erro) {
    if (erro.status !== 400) throw erro;
    await mostrar(res, erro.message, 400);
  }
};

exports.entrar = async (req, res) => {
  const telefone = String(req.body.telefone || '').trim();

  const bloqueio = await seguranca.bloqueioDeLogin(req, telefone);
  if (bloqueio) return mostrar(res, bloqueio, 429);

  const conta = await usuarios.autenticar(telefone, req.body.senha);
  if (!conta) {
    await seguranca.loginFalhou(req, 'cidadão', telefone);
    return mostrar(res, 'Telefone ou palavra-passe incorretos.', 401);
  }
  await concluir(req, res, conta.id);
};

exports.sair = async (req, res, next) => {
  const conta = req.session.conta;
  if (conta?.tipo === 'admin') await seguranca.registar(req, { tipo: 'sessao_terminada', admin: conta.id });
  const destino = conta?.tipo === 'admin' ? '/admin/entrar' : '/';
  req.session.destroy((erro) => (erro ? next(erro) : res.redirect(destino)));
};
