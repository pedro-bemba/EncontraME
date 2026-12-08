const administradores = require('../../services/administradores');
const iniciarSessao = require('../../middlewares/iniciarSessao');

exports.formulario = (req, res) => res.render('admin/auth', { erro: null });

exports.entrar = async (req, res) => {
  const conta = await administradores.autenticar(req.body.email, req.body.senha);
  if (!conta) return res.status(401).render('admin/auth', { erro: 'Credenciais incorretas.' });
  await iniciarSessao(req, { id: conta.id, tipo: 'admin' });
  res.redirect('/admin');
};
