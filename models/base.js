const db = require('../configs/database');

// operações comuns; só as colunas declaradas podem ser escritas
function criarModel(tabela, colunas, visiveis = ['id', ...colunas, 'criado_em', 'atualizado_em']) {
  const filtrar = (dados) =>
    Object.fromEntries(colunas.filter((c) => dados[c] !== undefined).map((c) => [c, dados[c]]));
  const campos = visiveis.join(', ');

  return {
    async listar({ limite = 50, inicio = 0 } = {}) {
      const [linhas] = await db.query(
        `select ${campos} from ${tabela} order by id desc limit ? offset ?`,
        [Number(limite), Number(inicio)]
      );
      return linhas;
    },
    async procurarPorId(id, ligacao = db) {
      const [[linha]] = await ligacao.query(`select ${campos} from ${tabela} where id = ?`, [id]);
      return linha || null;
    },
    async criar(dados, ligacao = db) {
      const [res] = await ligacao.query(`insert into ${tabela} set ?`, [filtrar(dados)]);
      return res.insertId;
    },
    async atualizar(id, dados, ligacao = db) {
      const valores = filtrar(dados);
      if (!Object.keys(valores).length) return false;
      const [res] = await ligacao.query(`update ${tabela} set ? where id = ?`, [valores, id]);
      return res.affectedRows > 0;
    },
  };
}

module.exports = criarModel;
