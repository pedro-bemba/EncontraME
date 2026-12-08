const casos = require('../../services/casos');
const seguranca = require('../../services/seguranca');
const localizacoes = require('../../services/localizacoes');
const { encerrar } = require('../../middlewares/exigirAdmin');

const urlDoPainel = (estado) =>
  `/admin?estado=${encodeURIComponent(casos.estados.includes(estado) ? estado : 'em andamento')}`;

exports.painel = async (req, res) => {
  const estado = String(req.query.estado || 'em andamento');
  const filtros = {
    q: String(req.query.q || ''),
    provincia: String(req.query.provincia || ''),
    municipio: String(req.query.municipio || ''),
  };
  const [lista, provincias, { municipios }] = await Promise.all([
    casos.listar(estado, filtros),
    localizacoes.provincias(),
    localizacoes.opcoes({ provincia: filtros.provincia }),
  ]);

  res.render('admin/dashboard', {
    titulo: 'Painel da polícia', estado, casos: lista, provincias, municipios, ...filtros,
  });
};

exports.mudarEstado = async (req, res, next) => {
  const adminId = req.session.conta.id;
  const antes = await casos.mudarEstado(req.params.id, req.body.estado, adminId, req.body.observacao);
  if (!antes) return next();

  await seguranca.registar(req, {
    tipo: 'caso_atualizado', admin: adminId, alvo: `caso #${antes.id}`,
    detalhe: antes.estado === req.body.estado
      ? `Observação atualizada (${antes.estado}).`
      : `Estado: ${antes.estado} → ${req.body.estado}.`,
  });
  if (await seguranca.avaliarAlteracoes(req, adminId)) return encerrar(req, res);

  req.session.aviso = `Caso #${antes.id} atualizado para "${req.body.estado}".`;
  res.redirect(urlDoPainel(req.body.voltar));
};
