const pessoas = require('../../services/pessoas');
const localizacoes = require('../../services/localizacoes');
const casos = require('../../services/casos');

exports.inicio = async (req, res) => {
  const [lista, provincias, totais] = await Promise.all([
    pessoas.pesquisar(req.query),
    localizacoes.provincias(),
    casos.contar(),
  ]);
  res.render('public/index', {
    titulo: 'Encontra-me',
    q: String(req.query.q || ''),
    provincia: String(req.query.provincia || ''),
    pessoas: lista,
    provincias,
    totais,
  });
};

exports.detalhe = async (req, res, next) => {
  const pessoa = await pessoas.detalhe(req.params.id);
  if (!pessoa) return next();
  res.render('public/pessoa', {
    titulo: `${pessoa.nome} ${pessoa.sobrenome}`,
    pessoa,
    contacto: await pessoas.contacto(req.params.id),
  });
};
