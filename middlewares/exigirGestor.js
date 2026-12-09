// gestão de agentes: só para gestores (o papel é lido por exigirAdmin)
module.exports = (req, res, next) => {
  if (res.locals.papel === 'gestor') return next();
  const erro = new Error('Só os gestores podem gerir os agentes.');
  erro.status = 403;
  erro.publica = true;
  return next(erro);
};
