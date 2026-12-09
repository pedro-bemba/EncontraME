const administradores = require('../../services/administradores');
const seguranca = require('../../services/seguranca');
const Administradores = require('../../models/administradores');
const Registos = require('../../models/registos');
const iniciarSessao = require('../../middlewares/iniciarSessao');
const { encerrar } = require('../../middlewares/exigirAdmin');
const { terminarSessoesDe } = require('../../configs/sessoes');

async function mostrar(req, res, { erro = null, status = 200 } = {}) {
  const id = req.session.conta.id;
  const [perfil, meusCasos, atividade] = await Promise.all([
    Administradores.perfil(id),
    Administradores.casosPorEstado(id),
    Registos.listar({ admin: id, limite: 15 }),
  ]);
  res.status(status).render('admin/perfil', {
    titulo: 'O meu perfil', pagina: 'perfil', perfil, meusCasos, atividade, erro,
    tipos: seguranca.TIPOS, regras: seguranca.REGRAS,
  });
}

exports.ver = (req, res) => mostrar(req, res);

exports.alterarSenha = async (req, res) => {
  const id = req.session.conta.id;

  if (!(await administradores.senhaCorreta(id, req.body.atual))) {
    if (await seguranca.senhaErradaNoPerfil(req, id)) return encerrar(req, res);
    return mostrar(req, res, { erro: 'A palavra-passe atual está incorreta.', status: 400 });
  }

  try {
    await administradores.alterarSenha(id, req.body.nova, req.body.confirmacao);
  } catch (erro) {
    if (erro.status !== 400) throw erro;
    return mostrar(req, res, { erro: erro.message, status: 400 });
  }

  await seguranca.registar(req, { tipo: 'senha_alterada', admin: id });
  const eraTemporaria = res.locals.trocarSenha;
  // nova sessão depois de mudar a senha; as outras sessões desta conta terminam
  await iniciarSessao(req, { id, tipo: 'admin' });
  seguranca.marcarSessao(req);
  await terminarSessoesDe('admin', id, req.sessionID);
  req.session.aviso = eraTemporaria ? 'Palavra-passe definida. Já tem acesso a toda a área da polícia.' : 'Palavra-passe alterada com sucesso.';
  res.redirect(eraTemporaria ? '/admin' : '/admin/perfil');
};
