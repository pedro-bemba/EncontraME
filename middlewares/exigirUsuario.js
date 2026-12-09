module.exports = (req, res, next) => {
  if (req.session.conta?.tipo === 'usuario') return next();
  // só páginas deste site ("//outro.site" seria um redirecionamento para fora)
  if (/^\/(?![\/\\])/.test(req.originalUrl)) req.session.voltarPara = req.originalUrl;
  res.redirect('/auth');
};
