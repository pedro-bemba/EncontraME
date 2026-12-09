const pessoas = require('../../services/pessoas');
const localizacoes = require('../../services/localizacoes');
const casos = require('../../services/casos');

exports.inicio = async (req, res) => {
  const filtros = {
    q: String(req.query.q || ''),
    provincia: String(req.query.provincia || ''),
    municipio: String(req.query.municipio || ''),
  };
  const [{ itens: lista, paginacao }, provincias, { municipios }, totais] = await Promise.all([
    pessoas.pesquisar(filtros, { pagina: req.query.pagina, caminho: '/', ancora: '#casos' }),
    localizacoes.provincias(),
    localizacoes.opcoes({ provincia: filtros.provincia }),
    casos.contar(),
  ]);
  res.render('public/index', {
    titulo: 'Encontra-me',
    ...filtros,
    pessoas: lista,
    paginacao,
    provincias,
    municipios,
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
