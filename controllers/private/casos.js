const casos = require('../../services/casos');
const seguranca = require('../../services/seguranca');
const localizacoes = require('../../services/localizacoes');
const notificacoes = require('../../services/notificacoes');
const { enderecoDoSite } = require('../../services/site');
const { encerrar } = require('../../middlewares/exigirAdmin');

// volta à mesma página e filtros do painel; só endereços do painel são aceites
const urlDoPainel = (voltar) => {
  const texto = String(voltar || '');
  if (/^\/admin(\?[^\s#]*)?$/.test(texto)) return texto;
  return `/admin?estado=${encodeURIComponent(casos.estados.includes(texto) ? texto : 'em andamento')}`;
};

exports.painel = async (req, res) => {
  const estado = String(req.query.estado || 'em andamento');
  const filtros = {
    q: String(req.query.q || ''),
    provincia: String(req.query.provincia || ''),
    municipio: String(req.query.municipio || ''),
  };
  const [{ itens: lista, paginacao }, provincias, { municipios }] = await Promise.all([
    casos.listar(estado, filtros, { pagina: req.query.pagina }),
    localizacoes.provincias(),
    localizacoes.opcoes({ provincia: filtros.provincia }),
  ]);

  res.render('admin/dashboard', {
    titulo: 'Painel da polícia', estado, casos: lista, paginacao, provincias, municipios, ...filtros,
    voltar: req.originalUrl,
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
  notificacoes.estadoMudou(antes.id, antes.estado, enderecoDoSite(req));
  if (await seguranca.avaliarAlteracoes(req, adminId)) return encerrar(req, res);

  req.session.aviso = `Caso #${antes.id} atualizado para "${req.body.estado}".`;
  res.redirect(urlDoPainel(req.body.voltar));
};
