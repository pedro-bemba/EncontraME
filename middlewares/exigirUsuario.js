module.exports = (req, res, next) => {
  if (req.session.conta?.tipo === 'usuario') return next();
  req.session.voltarPara = req.originalUrl;
  res.redirect('/auth');
};
