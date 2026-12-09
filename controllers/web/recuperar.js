const recuperacao = require('../../services/recuperacao');
const seguranca = require('../../services/seguranca');

const enderecoDoSite = (req) => (process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');

exports.formulario = (req, res) => res.render('public/recuperar', { titulo: 'Recuperar a palavra-passe', enviado: false, erro: null, email: '' });

exports.pedir = async (req, res) => {
  const email = String(req.body.email || '').trim().slice(0, 255);
  try {
    const usuario = await recuperacao.pedir(email, enderecoDoSite(req));
    if (usuario) await seguranca.registar(req, { tipo: 'recuperacao_pedida', usuario });
  } catch (erro) {
    if (erro.status !== 400) throw erro;
    return res.status(400).render('public/recuperar', { titulo: 'Recuperar a palavra-passe', enviado: false, erro: erro.message, email });
  }
  // a mesma resposta, exista ou não a conta
  res.render('public/recuperar', { titulo: 'Recuperar a palavra-passe', enviado: true, erro: null, email });
};

// a ligação do email: guarda o código na sessão e tira-o do endereço (não fica no histórico)
exports.abrirLigacao = async (req, res) => {
  req.session.recuperacao = String(req.params.codigo || '').slice(0, 100);
  res.redirect('/auth/redefinir');
};

async function mostrar(req, res, { erro = null, status = 200 } = {}) {
  const valido = Boolean(await recuperacao.valido(req.session.recuperacao));
  res.status(valido ? status : 400).render('public/redefinir', { titulo: 'Nova palavra-passe', valido, erro });
}

exports.formularioNova = (req, res) => mostrar(req, res);

exports.redefinir = async (req, res) => {
  let usuario;
  try {
    usuario = await recuperacao.redefinir(req.session.recuperacao, req.body.nova, req.body.confirmacao);
  } catch (erro) {
    if (erro.status !== 400) throw erro;
    return mostrar(req, res, { erro: erro.message, status: 400 });
  }
  await seguranca.registar(req, { tipo: 'recuperacao_concluida', usuario });
  delete req.session.recuperacao;
  res.redirect('/auth?aviso=senha');
};
