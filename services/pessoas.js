const db = require('../configs/database');
const Pessoas = require('../models/pessoas');
const Casos = require('../models/casos');
const { exigir } = require('./erros');

const pesquisar = ({ q, provincia }) =>
  Pessoas.pesquisarPublicas({ q: String(q || '').trim(), provincia: String(provincia || '') });

// a pessoa e o caso são gravados juntos, ou nenhum é gravado
async function reportar(dados, usuarioId) {
  exigir(dados, ['nome', 'sobrenome', 'aniversario', 'foto', 'relacao', 'provincia']);
  const ligacao = await db.getConnection();
  try {
    await ligacao.beginTransaction();
    const id = await Pessoas.criar(
      {
        ...dados,
        usuario: usuarioId,
        bi: dados.bi || null,
        municipio: dados.municipio || null,
        bairro: dados.bairro || null,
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
