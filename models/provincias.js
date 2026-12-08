const db = require('../configs/database');
const base = require('./base')('provincias', ['nome', 'capital']);

module.exports = {
  ...base,
  async listarPorNome() {
    const [linhas] = await db.query('select id, nome, capital from provincias order by nome');
    return linhas;
  },
};
