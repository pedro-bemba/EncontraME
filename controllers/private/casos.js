const casos = require('../../services/casos');

exports.painel = async (req, res) => {
  const estado = String(req.query.estado || 'em andamento');
  res.render('admin/dashboard', {
    estado, estados: casos.estados, casos: await casos.listar(estado),
  });
};

exports.mudarEstado = async (req, res) => {
  await casos.mudarEstado(req.params.id, req.body.estado, req.session.conta.id, req.body.observacao);
  res.redirect('/admin');
};
