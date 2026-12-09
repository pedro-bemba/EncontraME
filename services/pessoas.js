const db = require('../configs/database');
const Pessoas = require('../models/pessoas');
const Casos = require('../models/casos');
const localizacoes = require('./localizacoes');
const { exigir, limitar, exigirDataPassada } = require('./erros');
const { POR_PAGINA, paginar } = require('./paginacao');

// pesquisa pública paginada; devolve { itens, paginacao }
async function pesquisar({ q, provincia, municipio } = {}, { pagina, porPagina = POR_PAGINA, caminho = '/', ancora = '' } = {}) {
  const filtros = {
    q: String(q || '').trim().slice(0, 100),
    provincia: String(provincia || ''),
    municipio: String(municipio || ''),
  };
  const total = await Pessoas.contarPublicas(filtros);
  const paginacao = paginar({ total, pagina, porPagina, caminho, query: filtros, ancora });
  const itens = await Pessoas.pesquisarPublicas(filtros, { limite: porPagina, inicio: paginacao.inicio });
  return { itens, paginacao };
}

// a pessoa e o caso são gravados juntos, ou nenhum é gravado
async function reportar(dados, usuarioId) {
  exigir(dados, ['nome', 'sobrenome', 'aniversario', 'foto', 'relacao', 'provincia']);
  limitar(dados, {
    nome: [100, 'Nome'], sobrenome: [100, 'Sobrenome'], bi: [14, 'BI'], descricao: [2000, 'Descrição'],
  });
  exigirDataPassada(dados.aniversario);
  const local = await localizacoes.validar(dados);
  const ligacao = await db.getConnection();
  try {
    await ligacao.beginTransaction();
    const id = await Pessoas.criar(
      {
        ...dados,
        ...local,
        usuario: usuarioId,
        bi: dados.bi || null,
      },
      ligacao
    );
    await Casos.criar({ pessoa: id }, ligacao);
    await ligacao.commit();
    return id;
  } catch (erro) {
    await ligacao.rollback();
    throw erro;
  } finally {
    ligacao.release();
  }
}

module.exports = { pesquisar, reportar, contacto: (id) => Pessoas.contacto(id), detalhe: (id) => Pessoas.procurarPublica(id) };
