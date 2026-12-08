const db = require('../configs/database');
const base = require('./base')('casos', ['pessoa', 'admin', 'estado', 'observacao']);

module.exports = {
  ...base,
  async listarPorEstado(estado) {
    const [linhas] = await db.query(
      `select c.id, c.estado, c.observacao, c.admin, c.criado_em, p.id as pessoa, p.nome, p.sobrenome
       from casos c join pessoas p on p.id = c.pessoa
       where c.estado = ? order by c.criado_em desc`,
      [estado]
    );
    return linhas;
  },
};
