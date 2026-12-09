const administradores = require('../../services/administradores');
const seguranca = require('../../services/seguranca');
const iniciarSessao = require('../../middlewares/iniciarSessao');

const MOTIVOS = {
  sessao: 'A sua sessão foi encerrada por motivos de segurança. Entre novamente.',
  desativada: 'A sua conta foi desativada. Fale com o gestor da sua esquadra.',
};

const mostrar = (res, erro = null, status = 200) => res.status(status).render('admin/auth', { erro });

exports.formulario = (req, res) => mostrar(res, MOTIVOS[req.query.motivo] || null);

exports.entrar = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();

  const bloqueio = await seguranca.bloqueioDeLogin(req, email);
  if (bloqueio) return mostrar(res, bloqueio, 429);

  const conta = await administradores.autenticar(email, req.body.senha);
  if (!conta) {
    await seguranca.loginFalhou(req, 'polícia', email);
    return mostrar(res, 'Credenciais incorretas.', 401);
  }
  // só chega aqui com a palavra-passe certa: dizer que a conta está desativada não revela nada a mais
  if (conta.desativada) {
    await seguranca.registar(req, { tipo: 'login_desativado', gravidade: 'aviso', alvo: email });
    return mostrar(res, MOTIVOS.desativada, 403);
  }

  await iniciarSessao(req, { id: conta.id, tipo: 'admin' });
  seguranca.marcarSessao(req);
  await seguranca.registar(req, { tipo: 'login', admin: conta.id, alvo: email });
  res.redirect('/admin');
};
