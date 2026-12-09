const pessoas = require('../../services/pessoas');

// lista paginada (?pagina=, ?porPagina= até 50); o total vai nos cabeçalhos X-Total-*
exports.listar = async (req, res) => {
  const porPagina = Math.min(50, Math.max(1, Number.parseInt(req.query.porPagina, 10) || 12));
  const { itens, paginacao } = await pessoas.pesquisar(req.query, { pagina: req.query.pagina, porPagina, caminho: '/api/pessoas' });
  res.set({
    'X-Total-Count': String(paginacao.total),
    'X-Total-Pages': String(paginacao.totalPaginas),
    'X-Pagina': String(paginacao.atual),
  });
  res.json(itens);
};

exports.detalhe = async (req, res) => {
  const pessoa = await pessoas.detalhe(req.params.id);
  if (!pessoa) return res.status(404).json({ erro: 'Não encontrada' });
  res.json(pessoa);
};
