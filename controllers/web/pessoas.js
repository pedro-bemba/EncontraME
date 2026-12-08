const pessoas = require('../../services/pessoas');
const localizacoes = require('../../services/localizacoes');

exports.inicio = async (req, res) => {
  res.render('public/index', {
    titulo: 'Encontra-me',
    q: String(req.query.q || ''),
    provincia: String(req.query.provincia || ''),
    pessoas: await pessoas.pesquisar(req.query),
    provincias: await localizacoes.provincias(),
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
