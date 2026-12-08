module.exports = (req, res, next) => {
  if (req.session.conta?.tipo === 'admin') return next();
  res.redirect('/admin/entrar');
};
