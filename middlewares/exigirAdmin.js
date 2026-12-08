const seguranca = require('../services/seguranca');

function encerrar(req, res) {
  req.session.destroy(() => res.redirect('/admin/entrar?motivo=sessao'));
}

module.exports = async (req, res, next) => {
  const conta = req.session.conta;

  if (conta?.tipo === 'admin') {
    if (await seguranca.sessaoSuspeita(req)) return encerrar(req, res);
    return next();
  }

  // um cidadão com sessão a tentar entrar na área da polícia fica registado
  if (conta?.tipo === 'usuario') {
    await seguranca.registar(req, {
      tipo: 'acesso_negado', gravidade: 'aviso', usuario: conta.id,
      detalhe: `${req.method} ${req.originalUrl}`.slice(0, 500),
    });
  }
  res.redirect('/admin/entrar');
};

module.exports.encerrar = encerrar;
