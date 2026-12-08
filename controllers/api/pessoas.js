const pessoas = require('../../services/pessoas');

exports.listar = async (req, res) => res.json(await pessoas.pesquisar(req.query));

exports.detalhe = async (req, res) => {
  const pessoa = await pessoas.detalhe(req.params.id);
  if (!pessoa) return res.status(404).json({ erro: 'Não encontrada' });
  res.json(pessoa);
};
